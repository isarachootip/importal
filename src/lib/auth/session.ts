import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";
import { ROLES_META } from "@/lib/domain/aw-constants";
import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";
import { findStaffByDisplayName } from "@/lib/domain/mdsg-resolver";
import { formatUniqueUserLabel, type TeamAccessUserLike } from "@/lib/domain/team-access";
import { ApiError } from "@/lib/services/api-helpers";
import type { TrackerSession } from "./types";

export const ROLE_COOKIE = "aw_tracker_role";
export const USER_COOKIE = "aw_tracker_user";
export const USER_EMAIL_COOKIE = "aw_tracker_email";

const VALID_ROLES = new Set<TrackerRoleKey>(["import", "mdsg", "evp", "designer", "photographer", "mgmt", "admin"]);

async function resolveDbUser(
  role: TrackerRoleKey,
  rawEmail?: string,
  rawUser?: string
) {
  try {
    const activeUsers = await prisma.user.findMany({
      where: { isActive: true },
      orderBy: [{ orgLevel: "asc" }, { fullName: "asc" }],
    });
    if (activeUsers.length === 0) return null;

    const mapped: Array<TeamAccessUserLike & { id: string; raw: (typeof activeUsers)[number] }> = activeUsers.map(
      (u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        displayName: u.displayName,
        nickname: u.nickname ?? u.displayName,
        role: u.role.toLowerCase(),
        orgLevel: u.orgLevel,
        teamName: u.teamName,
        sdeptCodes: u.sdeptCodes,
        isActive: u.isActive,
        isAdmin: u.isAdmin,
        raw: u,
      })
    );

    const byEmail = rawEmail
      ? mapped.find((u) => u.email.toLowerCase() === rawEmail.toLowerCase() && u.role === role)
      : undefined;
    const byName = !byEmail && rawUser
      ? mapped.find(
          (u) =>
            u.role === role &&
            (formatUniqueUserLabel(u, mapped) === rawUser || u.displayName === rawUser || u.nickname === rawUser)
        )
      : undefined;
    const fallbackName = ROLES_META[role].defaultUser;
    const byDefault =
      mapped.find((u) => u.role === role && (u.displayName === fallbackName || u.nickname === fallbackName)) ??
      mapped.find((u) => u.role === role);

    const picked = byEmail ?? byName ?? byDefault;
    if (!picked) return null;

    return {
      user: picked.raw,
      uniqueLabel: formatUniqueUserLabel(picked, mapped),
    };
  } catch {
    return null;
  }
}

export async function getTrackerSession(): Promise<TrackerSession> {
  const store = await cookies();
  const rawRole = store.get(ROLE_COOKIE)?.value as TrackerRoleKey | undefined;
  const role: TrackerRoleKey = rawRole && VALID_ROLES.has(rawRole) ? rawRole : "import";
  const meta = ROLES_META[role];

  const rawEmail = store.get(USER_EMAIL_COOKIE)?.value;
  const rawUser = store.get(USER_COOKIE)?.value;

  const dbMatch = await resolveDbUser(role, rawEmail, rawUser);
  if (dbMatch) {
    const u = dbMatch.user;
    return {
      userId: u.id,
      role,
      roleName: meta.name,
      initials: meta.ini,
      userDisplayName: dbMatch.uniqueLabel,
      nickname: u.nickname ?? u.displayName,
      userEmail: u.email,
      orgLevel: u.orgLevel,
      teamName: u.teamName ?? null,
      sdeptCodes: u.sdeptCodes,
      isAdmin: role === "admin",
    };
  }

  const matched = rawUser ? findStaffByDisplayName(rawUser) : undefined;
  const activeStaff = matched && matched.role === role ? matched : findStaffByDisplayName(meta.defaultUser);

  return {
    role,
    roleName: meta.name,
    initials: meta.ini,
    userDisplayName: activeStaff?.displayName ?? meta.defaultUser,
    nickname: activeStaff?.nickname ?? activeStaff?.displayName ?? meta.defaultUser,
    userEmail: activeStaff?.email ?? "no-reply@chg.co.th",
    orgLevel: activeStaff?.orgLevel ?? "DM",
    teamName: activeStaff?.teamName ?? null,
    sdeptCodes: activeStaff?.sdeptCodes ?? [],
    isAdmin: role === "admin",
  };
}

export async function assertAdminSession(): Promise<TrackerSession> {
  const session = await getTrackerSession();
  if (session.role !== "admin") {
    throw new ApiError(403, "เฉพาะบทบาท Admin เท่านั้นที่ดำเนินการนี้ได้");
  }
  return session;
}
