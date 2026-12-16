import { cookies } from "next/headers";
import { getTrackerSession, ROLE_COOKIE, USER_COOKIE, USER_EMAIL_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ROLES_META } from "@/lib/domain/aw-constants";
import { findStaffByDisplayName } from "@/lib/domain/mdsg-resolver";
import { handleApiError, jsonOk } from "@/lib/services/api-helpers";
import { SessionSwitchSchema } from "@/lib/validations/aw-schemas";

export async function GET() {
  const session = await getTrackerSession();
  return jsonOk({ session });
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = SessionSwitchSchema.parse(body);
    const store = await cookies();
    const cookieOpts = { path: "/", httpOnly: false, sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 30 };

    store.set(ROLE_COOKIE, parsed.role, cookieOpts);

    let resolvedName = parsed.userDisplayName ?? ROLES_META[parsed.role].defaultUser;
    let resolvedEmail = parsed.userEmail ?? "";

    try {
      const dbUsers = await prisma.user.findMany({ where: { isActive: true } });
      const roleUsers = dbUsers.filter((u) => u.role.toLowerCase() === parsed.role);
      const byEmail = parsed.userEmail
        ? roleUsers.find((u) => u.email.toLowerCase() === parsed.userEmail?.toLowerCase())
        : undefined;
      const byName = !byEmail && parsed.userDisplayName
        ? roleUsers.find(
            (u) => u.displayName === parsed.userDisplayName || u.nickname === parsed.userDisplayName
          )
        : undefined;
      const picked = byEmail ?? byName ?? roleUsers[0];
      if (picked) {
        resolvedName = picked.nickname ?? picked.displayName;
        resolvedEmail = picked.email;
      }
    } catch {
      const chosen = parsed.userDisplayName
        ? findStaffByDisplayName(parsed.userDisplayName)
        : findStaffByDisplayName(ROLES_META[parsed.role].defaultUser);
      if (chosen && chosen.role === parsed.role) {
        resolvedName = chosen.displayName;
        resolvedEmail = chosen.email;
      }
    }

    store.set(USER_COOKIE, resolvedName, cookieOpts);
    if (resolvedEmail) {
      store.set(USER_EMAIL_COOKIE, resolvedEmail, cookieOpts);
    } else {
      store.delete(USER_EMAIL_COOKIE);
    }

    const session = await getTrackerSession();
    return jsonOk({ session });
  } catch (err) {
    return handleApiError(err);
  }
}
