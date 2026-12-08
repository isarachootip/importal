import { describe, expect, it } from "vitest";
import { resolveEventRecipientsFromStaff, type DirectoryUserRecord } from "@/lib/domain/email-recipients";
import { IMPORT_TEAMS } from "@/lib/domain/directory-import-design";
import type { JobRecord } from "@/lib/domain/job-types";
import { canManageUsers, createUserSchema, updateUserSchema } from "@/lib/validations/user-schemas";

const MOCK_STAFF: DirectoryUserRecord[] = [
  {
    email: "chthiranun@chg.co.th",
    displayName: "คุณหมู",
    nickname: "คุณหมู",
    role: "import",
    orgLevel: "DIV",
    teamName: IMPORT_TEAMS[0].name,
    teamColor: "blue",
    isTeamLead: true,
    productGroup: "Construction and Home Solution",
    sdeptCodes: [],
    isActive: true,
  },
  {
    email: "raamonwan@chg.co.th",
    displayName: "คุณบีม",
    nickname: "คุณบีม",
    role: "import",
    orgLevel: "DM",
    teamName: IMPORT_TEAMS[0].name,
    teamColor: "blue",
    isTeamLead: false,
    productGroup: "CE&Electrical",
    sdeptCodes: [],
    isActive: true,
  },
  {
    email: "potanya@chg.co.th",
    displayName: "คุณอ้อม",
    nickname: "คุณอ้อม",
    role: "designer",
    orgLevel: "DM",
    isTeamLead: false,
    sdeptCodes: [],
    isActive: true,
  },
  {
    email: "sangtnarin@chg.co.th",
    displayName: "คุณพีท",
    nickname: "คุณพีท",
    role: "designer",
    orgLevel: "DIV",
    isTeamLead: true,
    sdeptCodes: [],
    isActive: true,
  },
  {
    email: "rothanakit@chg.co.th",
    displayName: "คุณกฤต (Thanakit)",
    nickname: "คุณกฤต",
    role: "mdsg",
    orgLevel: "DIV",
    isTeamLead: false,
    sdeptCodes: [102, 203],
    isActive: true,
  },
  {
    email: "bhchodok@chg.co.th",
    displayName: "K.Chodok (EVP)",
    nickname: "คุณต้า",
    role: "evp",
    orgLevel: "EVP",
    isTeamLead: false,
    sdeptCodes: [],
    isActive: true,
  },
];

const MOCK_JOB = {
  id: "job-1",
  pi: "PI-2026-001",
  importer: "คุณบีม",
  designer: "คุณอ้อม",
  sdepts: [102],
  brand: "Kassa",
  items: 10,
  pat: 2,
} as unknown as JobRecord;

describe("user-schemas", () => {
  it("validates a valid Import user payload", () => {
    const parsed = createUserSchema.safeParse({
      email: "NewUser@chg.co.th",
      fullName: "New Import Staff",
      displayName: "คุณใหม่2",
      nickname: "คุณใหม่2",
      jobTitle: "Global Sourcing Manager",
      role: "import",
      orgLevel: "DIV",
      teamName: IMPORT_TEAMS[0].name,
      teamColor: "blue",
      isTeamLead: false,
      productGroup: "Lighting",
      sdeptCodes: [],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("newuser@chg.co.th");
    }
  });

  it("rejects invalid email and empty displayName", () => {
    const parsed = createUserSchema.safeParse({
      email: "not-an-email",
      fullName: "X",
      displayName: "",
      role: "import",
      orgLevel: "DM",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows partial updates via updateUserSchema", () => {
    const parsed = updateUserSchema.safeParse({
      email: "updated@chg.co.th",
      productGroup: "Tools",
      isTeamLead: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("enforces management permissions for mgmt/evp/team leads", () => {
    expect(canManageUsers("mgmt", "EVP", false)).toBe(true);
    expect(canManageUsers("evp", "EVP", false)).toBe(true);
    expect(canManageUsers("import", "DIV", true)).toBe(true);
    expect(canManageUsers("import", "DM", false)).toBe(false);
    expect(canManageUsers("designer", "DM", false)).toBe(false);
  });
});

describe("resolveEventRecipientsFromStaff", () => {
  it("automatically CCs the Import team lead when an Import member receives an email", () => {
    const rec = resolveEventRecipientsFromStaff(MOCK_JOB, "Import Review", MOCK_STAFF);
    expect(rec.to).toEqual(["คุณบีม"]);
    expect(rec.toEmails).toEqual(["raamonwan@chg.co.th"]);
    expect(rec.cc).toContain("คุณหมู");
    expect(rec.ccEmails).toContain("chthiranun@chg.co.th");
  });

  it("does not duplicate team lead in CC when the job importer IS the team lead", () => {
    const leadJob = { ...MOCK_JOB, importer: "คุณหมู" };
    const rec = resolveEventRecipientsFromStaff(leadJob, "Import Review", MOCK_STAFF);
    expect(rec.toEmails).toEqual(["chthiranun@chg.co.th"]);
    expect(rec.ccEmails).not.toContain("chthiranun@chg.co.th");
  });

  it("uses updated live DB email for MDSG review by sdept", () => {
    const rec = resolveEventRecipientsFromStaff(MOCK_JOB, "MDSG Review", MOCK_STAFF);
    expect(rec.toEmails).toEqual(["rothanakit@chg.co.th"]);
  });
});
