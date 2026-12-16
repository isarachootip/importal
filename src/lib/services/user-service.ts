import { OrgLevel, Prisma, TrackerRole, type User } from "@prisma/client";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { prisma } from "@/lib/db/prisma";
import { getOrgLevelRank } from "@/lib/domain/team-access";
import type { CreateUserInput, SetUserRoleInput, UpdateUserInput } from "@/lib/validations/user-schemas";
import { ApiError } from "./api-helpers";

const ROLE_TO_PRISMA: Record<CreateUserInput["role"], TrackerRole> = {
  import: TrackerRole.IMPORT,
  mdsg: TrackerRole.MDSG,
  evp: TrackerRole.EVP,
  designer: TrackerRole.DESIGNER,
  photographer: TrackerRole.PHOTOGRAPHER,
  mgmt: TrackerRole.MGMT,
  admin: TrackerRole.ADMIN,
};

export function toStaffClientEntry(u: User): StaffClientEntry {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    displayName: u.displayName,
    nickname: u.nickname ?? u.displayName,
    jobTitle: u.jobTitle ?? "",
    role: u.role.toLowerCase(),
    orgLevel: u.orgLevel,
    groupName: u.groupName ?? null,
    teamName: u.teamName ?? null,
    isAdmin: u.role === TrackerRole.ADMIN,
    productGroup: u.productGroup ?? null,
    sdeptCodes: u.sdeptCodes,
    isActive: u.isActive,
  };
}

export async function listAllUsers(includeInactive = true): Promise<StaffClientEntry[]> {
  const rows = await prisma.user.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ role: "asc" }, { teamName: "asc" }, { fullName: "asc" }],
  });
  return rows
    .sort((a, b) => {
      if (a.role !== b.role) return a.role.localeCompare(b.role);
      const tA = a.teamName ?? "";
      const tB = b.teamName ?? "";
      if (tA !== tB) return tA.localeCompare(tB);
      const rankDiff = getOrgLevelRank(b.orgLevel) - getOrgLevelRank(a.orgLevel);
      if (rankDiff !== 0) return rankDiff;
      return a.fullName.localeCompare(b.fullName);
    })
    .map(toStaffClientEntry);
}

function handlePrismaUniqueError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    throw new ApiError(409, "Email นี้มีอยู่ในระบบแล้ว");
  }
  throw err;
}

export async function createUserRecord(input: CreateUserInput): Promise<StaffClientEntry> {
  try {
    const created = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        displayName: input.displayName,
        nickname: input.nickname,
        jobTitle: input.jobTitle ?? null,
        role: ROLE_TO_PRISMA[input.role],
        orgLevel: input.orgLevel as OrgLevel,
        groupName: input.groupName ?? null,
        teamName: input.teamName ?? null,
        teamColor: null,
        isTeamLead: input.orgLevel === "SR_MGR",
        isAdmin: input.role === "admin",
        productGroup: input.productGroup ?? null,
        sdeptCodes: input.sdeptCodes,
        isActive: true,
      },
    });
    return toStaffClientEntry(created);
  } catch (err) {
    handlePrismaUniqueError(err);
  }
}

export async function updateUserRecord(id: string, input: UpdateUserInput): Promise<StaffClientEntry> {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "ไม่พบผู้ใช้งานในระบบ");

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(input.email !== undefined ? { email: input.email.toLowerCase() } : {}),
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
        ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
        ...(input.role !== undefined
          ? { role: ROLE_TO_PRISMA[input.role], isAdmin: input.role === "admin" }
          : {}),
        ...(input.orgLevel !== undefined
          ? { orgLevel: input.orgLevel as OrgLevel, isTeamLead: input.orgLevel === "SR_MGR" }
          : {}),
        ...(input.groupName !== undefined ? { groupName: input.groupName } : {}),
        ...(input.teamName !== undefined ? { teamName: input.teamName } : {}),
        ...(input.productGroup !== undefined ? { productGroup: input.productGroup } : {}),
        ...(input.sdeptCodes !== undefined ? { sdeptCodes: input.sdeptCodes } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return toStaffClientEntry(updated);
  } catch (err) {
    handlePrismaUniqueError(err);
  }
}

export async function updateUserRoleRecord(id: string, input: SetUserRoleInput): Promise<StaffClientEntry> {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "ไม่พบผู้ใช้งานในระบบ");

  const updated = await prisma.user.update({
    where: { id },
    data: {
      role: ROLE_TO_PRISMA[input.role],
      orgLevel: input.orgLevel as OrgLevel,
      isTeamLead: input.orgLevel === "SR_MGR",
      isAdmin: input.role === "admin",
    },
  });
  return toStaffClientEntry(updated);
}

export async function deleteOrDeactivateUser(
  id: string
): Promise<{ mode: "deleted" | "deactivated"; user?: StaffClientEntry }> {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "ไม่พบผู้ใช้งานในระบบ");

  const refCount = await prisma.packagingJob.count({
    where: {
      OR: [{ importerName: existing.displayName }, { designerName: existing.displayName }],
    },
  });

  if (refCount > 0) {
    const deactivated = await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
    return { mode: "deactivated", user: toStaffClientEntry(deactivated) };
  }

  await prisma.user.delete({ where: { id } });
  return { mode: "deleted" };
}
