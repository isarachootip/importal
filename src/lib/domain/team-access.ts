export const IMPORT_TEAM_CONSTRUCTION = "Construction & Home Solution";
export const IMPORT_TEAM_HOUSEHOLD = "Household & Home decor' & Fashion Lifestyle";
export const IMPORT_TEAM_HOME_FUR = "Home Fur, Gardening & Hardware";
export const IMPORT_TEAM_TISI = "TISI, FDA, ชั่งตวงวัด";

export const IMPORT_TEAM_NAMES = [
  IMPORT_TEAM_CONSTRUCTION,
  IMPORT_TEAM_HOUSEHOLD,
  IMPORT_TEAM_HOME_FUR,
  IMPORT_TEAM_TISI,
] as const;

export type ImportTeamName = (typeof IMPORT_TEAM_NAMES)[number];

export const IMPORT_TEAM_SDEPTS: Record<ImportTeamName, number[]> = {
  [IMPORT_TEAM_CONSTRUCTION]: [
    201, 202, 301, 302, 303, 304, 306, 307, 408, 409, 410, 411, 412, 1015,
  ],
  [IMPORT_TEAM_HOUSEHOLD]: [
    402, 405, 407, 807, 902, 903, 904, 905, 906, 907,
  ],
  [IMPORT_TEAM_HOME_FUR]: [
    101, 102, 104, 105, 106, 107, 108, 110, 111, 112, 113, 114, 204, 205, 401, 406,
  ],
  [IMPORT_TEAM_TISI]: [],
};

export function isAllSdeptImportTeam(teamName?: string | null): boolean {
  return teamName === IMPORT_TEAM_TISI;
}

export const ORG_LEVEL_RANK: Record<string, number> = {
  EVP: 6,
  VP: 5,
  GM: 4,
  SR_MGR: 3,
  DIV: 2,
  DM: 1,
  TEAM: 0,
};

export interface TeamAccessUserLike {
  email: string;
  fullName?: string;
  displayName: string;
  nickname?: string | null;
  role: string;
  orgLevel: string;
  teamName?: string | null;
  sdeptCodes: number[];
  isActive?: boolean;
  isAdmin?: boolean;
}

export function getOrgLevelRank(level: string): number {
  return ORG_LEVEL_RANK[level] ?? 0;
}

/**
 * Finds the active leader in the same team and role with strictly higher OrgLevel.
 * Automatically resolves SR_MGR (or GM/VP) for DIV/DM team members without any manual flag.
 */
export function findTeamLeadByLevel<T extends TeamAccessUserLike>(
  member: T,
  staffList: readonly T[]
): T | undefined {
  if (!member.teamName) return undefined;
  const memberRank = getOrgLevelRank(member.orgLevel);
  const memberEmail = member.email.toLowerCase();

  const higherPeers = staffList.filter(
    (u) =>
      u.isActive !== false &&
      u.role === member.role &&
      u.teamName === member.teamName &&
      u.email.toLowerCase() !== memberEmail &&
      getOrgLevelRank(u.orgLevel) > memberRank
  );
  if (higherPeers.length === 0) return undefined;

  return [...higherPeers].sort(
    (a, b) => getOrgLevelRank(b.orgLevel) - getOrgLevelRank(a.orgLevel)
  )[0];
}

/**
 * Returns allowed Sdept codes for job creation, or `null` when unrestricted (Admin / MGMT).
 * Uses explicit user sdeptCodes if set, otherwise falls back to the Import team's default mapping.
 */
export function resolveAllowedSdepts(user?: TeamAccessUserLike | null): number[] | null {
  if (!user) return null;
  if (user.role === "admin" || user.role === "mgmt") return null;
  if (user.role !== "import") return null;
  if (user.sdeptCodes.length > 0) return [...user.sdeptCodes];
  if (isAllSdeptImportTeam(user.teamName)) return null;
  const teamSdepts = user.teamName
    ? (IMPORT_TEAM_SDEPTS as Record<string, number[] | undefined>)[user.teamName]
    : undefined;
  if (teamSdepts) {
    return [...teamSdepts];
  }
  return [];
}

export function isSdeptAllowedForUser(
  user: TeamAccessUserLike | null | undefined,
  sdepts: readonly number[]
): boolean {
  const allowed = resolveAllowedSdepts(user);
  if (allowed === null) return true;
  const allowedSet = new Set(allowed);
  return sdepts.every((code) => allowedSet.has(code));
}

export function getDefaultSdeptsForTeam(teamName?: string | null): number[] {
  if (!teamName) return [];
  const teamSdepts = (IMPORT_TEAM_SDEPTS as Record<string, number[] | undefined>)[teamName];
  return teamSdepts ? [...teamSdepts] : [];
}

/**
 * Formats a user's nickname for dropdowns, appending "(FirstName)" automatically
 * when multiple active users share the same nickname.
 */
export function formatUniqueUserLabel(
  user: Pick<TeamAccessUserLike, "displayName" | "nickname" | "fullName" | "isActive">,
  staffList: readonly Pick<TeamAccessUserLike, "displayName" | "nickname" | "isActive">[]
): string {
  const base = (user.nickname || user.displayName).trim();
  const baseNorm = base.toLowerCase();
  const duplicates = staffList.filter(
    (u) => u.isActive !== false && (u.nickname || u.displayName).trim().toLowerCase() === baseNorm
  );
  if (duplicates.length <= 1 || base.includes("(")) return base;
  const firstName = (user.fullName ?? "").trim().split(/\s+/)[0];
  return firstName ? `${base} (${firstName})` : base;
}
