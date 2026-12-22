import { describe, expect, it } from "vitest";
import { IMPORT_STAFF, IMPORT_TEAMS, SDEPT_MASTER } from "@/lib/domain/directory-import-design";
import { resolveEventRecipientsFromStaff, type DirectoryUserRecord } from "@/lib/domain/email-recipients";
import type { JobRecord } from "@/lib/domain/job-types";
import {
  findTeamLeadByLevel,
  formatUniqueUserLabel,
  IMPORT_TEAM_CONSTRUCTION,
  IMPORT_TEAM_HOME_FUR,
  IMPORT_TEAM_HOUSEHOLD,
  IMPORT_TEAM_SDEPTS,
  IMPORT_TEAM_TISI,
  isAllSdeptImportTeam,
  isSdeptAllowedForUser,
  resolveAllowedSdepts,
} from "@/lib/domain/team-access";
import {
  createUserSchema,
  isAdminRole,
  setUserRoleSchema,
  TRACKER_ROLE_VALUES,
  updateUserSchema,
} from "@/lib/validations/user-schemas";
import { SessionSwitchSchema } from "@/lib/validations/aw-schemas";

const MOCK_STAFF: DirectoryUserRecord[] = [
  {
    email: "chthiranun@chg.co.th",
    fullName: "Thiranun Chiammanchit",
    displayName: "คุณหมู",
    nickname: "คุณหมู",
    role: "import",
    orgLevel: "SR_MGR",
    teamName: IMPORT_TEAMS[0].name,
    productGroup: "Construction and Home Solution",
    sdeptCodes: IMPORT_TEAM_SDEPTS[IMPORT_TEAMS[0].name],
    isActive: true,
    isAdmin: true,
  },
  {
    email: "sonatcha@chg.co.th",
    fullName: "Natcha Somsawang",
    displayName: "คุณเอิง",
    nickname: "คุณเอิง",
    role: "import",
    orgLevel: "DIV",
    teamName: IMPORT_TEAMS[0].name,
    productGroup: "Floor&Tile",
    sdeptCodes: [306, 307],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "raamonwan@chg.co.th",
    fullName: "Amonwan Rakau",
    displayName: "คุณบีม",
    nickname: "คุณบีม",
    role: "import",
    orgLevel: "DM",
    teamName: IMPORT_TEAMS[0].name,
    productGroup: "CE&Electrical",
    sdeptCodes: [],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "ropiyaorn@chg.co.th",
    fullName: "Piyaorn Rojkitpanyakul",
    displayName: "คุณเก๋",
    nickname: "คุณเก๋",
    role: "import",
    orgLevel: "DIV",
    teamName: IMPORT_TEAMS[1].name,
    productGroup: "Toy, Sport",
    sdeptCodes: [],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "chkawaree@chg.co.th",
    fullName: "Kawaree Chaloenlap",
    displayName: "คุณเก๋",
    nickname: "คุณเก๋",
    role: "import",
    orgLevel: "SR_MGR",
    teamName: IMPORT_TEAMS[2].name,
    productGroup: "Home Fur, Gardening and Hardware Product",
    sdeptCodes: IMPORT_TEAM_SDEPTS[IMPORT_TEAMS[2].name],
    isActive: true,
    isAdmin: true,
  },
  {
    email: "potanya@chg.co.th",
    fullName: "Tanya Poorin",
    displayName: "คุณอ้อม",
    nickname: "คุณอ้อม",
    role: "designer",
    orgLevel: "DM",
    sdeptCodes: [],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "sangtnarin@chg.co.th",
    fullName: "Narin Sangthai",
    displayName: "คุณพีท",
    nickname: "คุณพีท",
    role: "designer",
    orgLevel: "DIV",
    sdeptCodes: [],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "rothanakit@chg.co.th",
    fullName: "Thanakit R.",
    displayName: "คุณกฤต (Thanakit)",
    nickname: "คุณกฤต",
    role: "mdsg",
    orgLevel: "DIV",
    sdeptCodes: [102, 203],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "bhchodok@chg.co.th",
    fullName: "Chodok (EVP MDSG)",
    displayName: "K.Chodok (EVP)",
    nickname: "คุณต้า",
    role: "evp",
    orgLevel: "EVP",
    sdeptCodes: [],
    isActive: true,
    isAdmin: false,
  },
  {
    email: "admin@chg.co.th",
    fullName: "System Administrator",
    displayName: "Admin",
    nickname: "Admin",
    role: "admin",
    orgLevel: "EVP",
    sdeptCodes: [],
    isActive: true,
    isAdmin: true,
  },
];

const MOCK_JOB = {
  id: "job-1",
  pi: "PI2612160001",
  importer: "คุณบีม",
  designer: "คุณอ้อม",
  sdepts: [102],
  brand: "Kassa",
  items: 10,
  pat: 2,
} as unknown as JobRecord;

describe("user-schemas & admin permissions", () => {
  it("validates a valid Import user payload using single nickname/displayName", () => {
    const parsed = createUserSchema.safeParse({
      email: "NewUser@chg.co.th",
      fullName: "New Import Staff",
      nickname: "คุณใหม่2",
      jobTitle: "Global Sourcing Manager",
      role: "import",
      orgLevel: "SR_MGR",
      teamName: IMPORT_TEAMS[0].name,
      productGroup: "Lighting",
      sdeptCodes: [201, 202],
      isAdmin: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("newuser@chg.co.th");
      expect(parsed.data.displayName).toBe("คุณใหม่2");
      expect(parsed.data.nickname).toBe("คุณใหม่2");
      expect(parsed.data.isAdmin).toBe(false);
    }

    const adminParsed = createUserSchema.safeParse({
      email: "Admin2@chg.co.th",
      fullName: "Second Admin",
      nickname: "Admin2",
      role: "admin",
      orgLevel: "EVP",
    });
    expect(adminParsed.success).toBe(true);
    if (adminParsed.success) {
      expect(adminParsed.data.role).toBe("admin");
      expect(adminParsed.data.isAdmin).toBe(true);
    }
  });

  it("rejects invalid email and empty nickname/displayName", () => {
    const parsed = createUserSchema.safeParse({
      email: "not-an-email",
      fullName: "X",
      nickname: "",
      role: "import",
      orgLevel: "DM",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows partial updates via updateUserSchema and role updates via setUserRoleSchema", () => {
    expect(updateUserSchema.safeParse({ email: "updated@chg.co.th", isAdmin: true }).success).toBe(true);
    const roleParsed = setUserRoleSchema.safeParse({ role: "designer", orgLevel: "DIV", isAdmin: false });
    expect(roleParsed.success).toBe(true);
  });

  it("includes admin as a dedicated role and restricts admin access strictly to role === 'admin'", () => {
    expect(TRACKER_ROLE_VALUES).toContain("admin");
    expect(SessionSwitchSchema.safeParse({ role: "admin" }).success).toBe(true);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("ADMIN")).toBe(true);
    expect(isAdminRole("import")).toBe(false);
    expect(isAdminRole("mgmt")).toBe(false);
    expect(isAdminRole("evp")).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });
});

describe("team-access & level-based Auto-CC", () => {
  it("defines all 4 Import teams including TISI, FDA, ชั่งตวงวัด", () => {
    const names = IMPORT_TEAMS.map((t) => t.name);
    expect(names).toEqual([
      "Construction & Home Solution",
      "Household & Home decor' & Fashion Lifestyle",
      "Home Fur, Gardening & Hardware",
      "TISI, FDA, ชั่งตวงวัด",
    ]);
  });

  it("matches Data Review by import directory (26 Import staff, Sdepts, and updated profiles)", () => {
    expect(IMPORT_STAFF).toHaveLength(26);
    expect(IMPORT_STAFF.filter((u) => u.teamName === IMPORT_TEAM_CONSTRUCTION)).toHaveLength(8);
    expect(IMPORT_STAFF.filter((u) => u.teamName === IMPORT_TEAM_HOUSEHOLD)).toHaveLength(8);
    expect(IMPORT_STAFF.filter((u) => u.teamName === IMPORT_TEAM_HOME_FUR)).toHaveLength(7);
    expect(IMPORT_STAFF.filter((u) => u.teamName === IMPORT_TEAM_TISI)).toHaveLength(3);

    const pat = IMPORT_STAFF.find((u) => u.email.toLowerCase() === "tepatcharada@chg.co.th");
    expect(pat?.nickname).toBe("คุณพัด");
    expect(pat?.orgLevel).toBe("DIV");

    const tum = IMPORT_STAFF.find((u) => u.email.toLowerCase() === "sathanakrit@chg.co.th");
    expect(tum?.nickname).toBe("คุณตั้ม");
    expect(tum?.teamName).toBe(IMPORT_TEAM_CONSTRUCTION);
    expect(tum?.orgLevel).toBe("DM");

    const oil = IMPORT_STAFF.find((u) => u.email.toLowerCase() === "chuchidapha@chg.co.th");
    expect(oil?.jobTitle).toBe("Global Sourcing Manager");
    expect(oil?.orgLevel).toBe("DIV");

    const nude = IMPORT_STAFF.find((u) => u.email.toLowerCase() === "phrungnari@chg.co.th");
    expect(nude?.nickname).toBe("คุณนู้ด");
    expect(nude?.teamName).toBe(IMPORT_TEAM_HOUSEHOLD);

    const aomTisi = IMPORT_STAFF.find((u) => u.email.toLowerCase() === "thphattrawan@chg.co.th");
    expect(aomTisi?.nickname).toBe("คุณอ้อม");
    expect(aomTisi?.teamName).toBe(IMPORT_TEAM_TISI);
    expect(aomTisi?.orgLevel).toBe("SR_MGR");
    expect(aomTisi?.sdeptCodes).toEqual([]);

    const sdeptSet = new Set(SDEPT_MASTER.map((s) => s.code));
    expect(sdeptSet.has(112)).toBe(true);
    expect(sdeptSet.has(306)).toBe(true);
    expect(sdeptSet.has(1015)).toBe(true);

    expect(IMPORT_TEAM_SDEPTS[IMPORT_TEAM_CONSTRUCTION]).toEqual([
      201, 202, 301, 302, 303, 304, 306, 307, 408, 409, 410, 411, 412, 1015,
    ]);
    expect(IMPORT_TEAM_SDEPTS[IMPORT_TEAM_HOUSEHOLD]).toEqual([
      402, 405, 407, 807, 902, 903, 904, 905, 906, 907,
    ]);
    expect(IMPORT_TEAM_SDEPTS[IMPORT_TEAM_HOME_FUR]).toEqual([
      101, 102, 104, 105, 106, 107, 108, 110, 111, 112, 113, 114, 204, 205, 401, 406,
    ]);
    expect(IMPORT_TEAM_SDEPTS[IMPORT_TEAM_TISI]).toEqual([]);
  });

  it("grants All Sdept access and SR_MGR Auto-CC for TISI, FDA, ชั่งตวงวัด team", () => {
    const tisiStaff: DirectoryUserRecord[] = [
      {
        email: "thphattrawan@chg.co.th",
        fullName: "Phattrawan Thanupong",
        displayName: "คุณอ้อม",
        nickname: "คุณอ้อม",
        role: "import",
        orgLevel: "SR_MGR",
        teamName: IMPORT_TEAM_TISI,
        sdeptCodes: [],
        isActive: true,
      },
      {
        email: "wokriangkrai@chg.co.th",
        fullName: "Kriangkai Wonghanasue",
        displayName: "อาร์ม",
        nickname: "อาร์ม",
        role: "import",
        orgLevel: "DM",
        teamName: IMPORT_TEAM_TISI,
        sdeptCodes: [],
        isActive: true,
      },
      ...MOCK_STAFF,
    ];

    expect(isAllSdeptImportTeam(IMPORT_TEAM_TISI)).toBe(true);
    expect(isAllSdeptImportTeam(IMPORT_TEAM_CONSTRUCTION)).toBe(false);
    expect(resolveAllowedSdepts(tisiStaff[1])).toBeNull();
    expect(isSdeptAllowedForUser(tisiStaff[1], [101, 306, 907, 1015])).toBe(true);
    expect(findTeamLeadByLevel(tisiStaff[1]!, tisiStaff)?.email).toBe("thphattrawan@chg.co.th");

    const sameNickJob = { ...MOCK_JOB, importer: "คุณอ้อม", designer: "คุณอ้อม" };
    const impRec = resolveEventRecipientsFromStaff(sameNickJob, "Import Review", tisiStaff);
    expect(impRec.toEmails).toEqual(["thphattrawan@chg.co.th"]);
    const desRec = resolveEventRecipientsFromStaff(sameNickJob, "Info Checking", tisiStaff);
    expect(desRec.toEmails).toEqual(["potanya@chg.co.th"]);
  });

  it("finds team lead dynamically by same team and higher OrgLevel (SR_MGR > DIV > DM)", () => {
    const leadForDm = findTeamLeadByLevel(MOCK_STAFF[2]!, MOCK_STAFF);
    expect(leadForDm?.email).toBe("chthiranun@chg.co.th");

    const leadForDiv = findTeamLeadByLevel(MOCK_STAFF[1]!, MOCK_STAFF);
    expect(leadForDiv?.email).toBe("chthiranun@chg.co.th");

    const leadForSrMgr = findTeamLeadByLevel(MOCK_STAFF[0]!, MOCK_STAFF);
    expect(leadForSrMgr).toBeUndefined();
  });

  it("CCs SR_MGR team lead automatically based on team + level without isTeamLead flag", () => {
    const rec = resolveEventRecipientsFromStaff(MOCK_JOB, "Import Review", MOCK_STAFF);
    expect(rec.to).toEqual(["คุณบีม"]);
    expect(rec.cc).toContain("คุณหมู");
    expect(rec.ccEmails).toContain("chthiranun@chg.co.th");
  });

  it("does not duplicate SR_MGR in CC when importer is SR_MGR", () => {
    const leadJob = { ...MOCK_JOB, importer: "คุณหมู" };
    const rec = resolveEventRecipientsFromStaff(leadJob, "Import Review", MOCK_STAFF);
    expect(rec.toEmails).toEqual(["chthiranun@chg.co.th"]);
    expect(rec.ccEmails).not.toContain("chthiranun@chg.co.th");
  });

  it("enforces user-level Sdept override, falls back to team Sdepts, and allows only Admin/MGMT all Sdepts", () => {
    expect(resolveAllowedSdepts(MOCK_STAFF[1])).toEqual([306, 307]);
    expect(resolveAllowedSdepts(MOCK_STAFF[2])).toEqual(IMPORT_TEAM_SDEPTS[IMPORT_TEAMS[0].name]);
    expect(resolveAllowedSdepts(MOCK_STAFF[0])).toEqual(IMPORT_TEAM_SDEPTS[IMPORT_TEAMS[0].name]); // Import SR_MGR stays scoped to team Sdepts
    expect(resolveAllowedSdepts(MOCK_STAFF[9])).toBeNull(); // Dedicated Admin role can access all Sdepts
  });

  it("disambiguates duplicate nicknames using first name in parentheses", () => {
    expect(formatUniqueUserLabel(MOCK_STAFF[0]!, MOCK_STAFF)).toBe("คุณหมู");
    expect(formatUniqueUserLabel(MOCK_STAFF[3]!, MOCK_STAFF)).toBe("คุณเก๋ (Piyaorn)");
    expect(formatUniqueUserLabel(MOCK_STAFF[4]!, MOCK_STAFF)).toBe("คุณเก๋ (Kawaree)");
  });
});
