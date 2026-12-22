import type { JobRecord } from "./job-types";
import { DESIGNER_STAFF, IMPORT_STAFF, SPECIAL_STAFF } from "./directory-import-design";
import { MDSG_STAFF } from "./directory-mdsg";
import { findTeamLeadByLevel, formatUniqueUserLabel, getOrgLevelRank } from "./team-access";

export interface DirectoryUserRecord {
  email: string;
  fullName?: string;
  displayName: string;
  nickname: string;
  role: string;
  orgLevel: string;
  teamName?: string | null;
  productGroup?: string | null;
  sdeptCodes: number[];
  isActive: boolean;
  isAdmin?: boolean;
}

export interface ResolvedEventRecipients {
  to: string[];
  toEmails: string[];
  cc: string[];
  ccEmails: string[];
}

export function getFallbackDirectoryUsers(): DirectoryUserRecord[] {
  return [...DESIGNER_STAFF, ...IMPORT_STAFF, ...MDSG_STAFF, ...SPECIAL_STAFF].map((u) => ({
    email: u.email.toLowerCase(),
    fullName: u.fullName,
    displayName: u.displayName,
    nickname: u.nickname,
    role: u.role,
    orgLevel: u.orgLevel,
    teamName: u.teamName ?? null,
    productGroup: u.productGroup ?? null,
    sdeptCodes: u.sdeptCodes,
    isActive: true,
    isAdmin: u.isAdmin ?? false,
  }));
}

function findUser(
  staff: DirectoryUserRecord[],
  name: string,
  preferredRole?: string
): DirectoryUserRecord | undefined {
  const matches = (u: DirectoryUserRecord) =>
    formatUniqueUserLabel(u, staff) === name || u.displayName === name || u.nickname === name;
  if (preferredRole) {
    const byRole = staff.find((u) => u.role === preferredRole && matches(u));
    if (byRole) return byRole;
  }
  return staff.find(matches);
}

function appendUnique(
  names: string[],
  emails: string[],
  existingEmails: Set<string>,
  displayName: string,
  email: string
) {
  const norm = email.toLowerCase();
  if (existingEmails.has(norm)) return;
  existingEmails.add(norm);
  names.push(displayName);
  emails.push(email);
}

function resolveMdsgFromStaff(staff: DirectoryUserRecord[], sdeptCodes: number[]) {
  const codeSet = new Set(sdeptCodes);
  const matched = staff.filter(
    (u) => u.isActive && u.role === "mdsg" && u.sdeptCodes.some((c) => codeSet.has(c))
  );
  const uniqNames = [...new Set(matched.map((p) => p.nickname || p.displayName))];
  const displayLabel =
    uniqNames.length > 0
      ? `MDSG (${uniqNames.slice(0, 4).join(", ")}${uniqNames.length > 4 ? ` +${uniqNames.length - 4}` : ""} · Sdept ${sdeptCodes.join(", ")})`
      : `MDSG · Buyer / GM / VP (Sdept ${sdeptCodes.join(", ")})`;
  const emails = [...new Set(matched.map((p) => p.email))];
  return { displayLabel, emails };
}

export function resolveEventRecipientsFromStaff(
  j: JobRecord,
  key: string,
  staffList: DirectoryUserRecord[]
): ResolvedEventRecipients {
  const active = staffList.filter((u) => u.isActive);
  const impUser = findUser(active, j.importer, "import") ?? findUser(staffList, j.importer, "import");
  const desUser = findUser(active, j.designer, "designer") ?? findUser(staffList, j.designer, "designer");

  const impEmail = impUser?.email ?? "import@chg.co.th";
  const desEmail = desUser?.email ?? "designer@chg.co.th";

  const evpUser = active.find((u) => u.role === "evp");
  const photoUser = active.find((u) => u.role === "photographer");
  const desGm = [...active.filter((u) => u.role === "designer")].sort(
    (a, b) => getOrgLevelRank(b.orgLevel) - getOrgLevelRank(a.orgLevel)
  )[0];
  const mdsg = resolveMdsgFromStaff(active, j.sdepts);

  const evp = { display: evpUser?.displayName ?? "K.Chodok (EVP)", email: evpUser?.email ?? "BhChodok@chg.co.th" };
  const photo = { display: photoUser?.displayName ?? "Photo Team", email: photoUser?.email ?? "photo@chg.co.th" };
  const dgm = { display: desGm ? `${desGm.nickname || desGm.displayName} (Designer GM)` : "คุณพีท (Designer GM)", email: desGm?.email ?? "SangtNarin@chg.co.th" };

  let base: ResolvedEventRecipients;
  let includesImport = false;

  switch (key) {
    case "_create":
    case "Info Checking":
      base = { to: [j.designer], toEmails: [desEmail], cc: [], ccEmails: [] };
      break;
    case "Info Incomplete":
    case "Drafting":
    case "Import Review":
    case "Send to Factory":
      includesImport = true;
      base = { to: [j.importer], toEmails: [impEmail], cc: [], ccEmails: [] };
      break;
    case "Photo Shoot":
      base = { to: [photo.display], toEmails: [photo.email], cc: [j.designer], ccEmails: [desEmail] };
      break;
    case "MDSG Review":
      base = { to: [mdsg.displayLabel], toEmails: mdsg.emails, cc: [], ccEmails: [] };
      break;
    case "Revising":
    case "Present AW":
    case "EVP Revising":
    case "Final AW":
      includesImport = true;
      base = { to: [j.designer], toEmails: [desEmail], cc: [j.importer], ccEmails: [impEmail] };
      break;
    case "EVP Review":
      base = { to: [evp.display], toEmails: [evp.email], cc: [dgm.display], ccEmails: [dgm.email] };
      break;
    case "In Production":
      base = { to: [j.designer], toEmails: [desEmail], cc: [], ccEmails: [] };
      break;
    case "Release SO":
      includesImport = true;
      base = {
        to: [mdsg.displayLabel, j.designer],
        toEmails: [...new Set([...mdsg.emails, desEmail])],
        cc: [j.importer],
        ccEmails: [impEmail],
      };
      break;
    case "Goods Received":
      includesImport = true;
      base = { to: [j.importer], toEmails: [impEmail], cc: [j.designer], ccEmails: [desEmail] };
      break;
    case "Cancelled":
      includesImport = true;
      base = { to: [j.importer, j.designer], toEmails: [impEmail, desEmail], cc: [], ccEmails: [] };
      break;
    default:
      includesImport = true;
      base = { to: [j.importer], toEmails: [impEmail], cc: [], ccEmails: [] };
      break;
  }

  // Automatically CC the higher-level Import team lead based on teamName + orgLevel
  if (includesImport && impUser) {
    const teamLead = findTeamLeadByLevel(impUser, active);
    if (teamLead) {
      const seen = new Set([...base.toEmails, ...base.ccEmails].map((e) => e.toLowerCase()));
      appendUnique(base.cc, base.ccEmails, seen, formatUniqueUserLabel(teamLead, active), teamLead.email);
    }
  }

  return base;
}
