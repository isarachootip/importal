import { describe, expect, it } from "vitest";
import { OTHER_SUPPLIER } from "@/lib/domain/aw-constants";
import {
  areSerializedDraftsEqual,
  canAccessCreateDraft,
  CREATE_DRAFT_PREFIX,
  createNewDraftKey,
  isCreateDraftAuthorizedRole,
  isCreateDraftKey,
  isDraftOwner,
  listAccessibleCreateDrafts,
  matchesDraftSearch,
  summarizeCreateDraft,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";
import { IMPORT_TEAM_CONSTRUCTION, IMPORT_TEAM_HOUSEHOLD } from "@/lib/domain/team-access";

const ADMIN_SESSION = {
  role: "admin" as const,
  userEmail: "admin@chg.co.th",
  userDisplayName: "Admin",
  orgLevel: "EVP",
  teamName: null,
};

const MGMT_SESSION = {
  role: "mgmt" as const,
  userEmail: "mgmt@chg.co.th",
  userDisplayName: "Management",
  orgLevel: "EVP",
  teamName: null,
};

const MOO_SESSION = {
  role: "import" as const,
  userEmail: "moo@chg.co.th",
  userDisplayName: "คุณหมู",
  orgLevel: "SR_MGR",
  teamName: IMPORT_TEAM_CONSTRUCTION,
};

const DIV_T1_SESSION = {
  role: "import" as const,
  userEmail: "div1@chg.co.th",
  userDisplayName: "คุณเอิง",
  orgLevel: "DIV",
  teamName: IMPORT_TEAM_CONSTRUCTION,
};

const BEE_SESSION = {
  role: "import" as const,
  userEmail: "bee@chg.co.th",
  userDisplayName: "คุณบี",
  orgLevel: "DM",
  teamName: IMPORT_TEAM_CONSTRUCTION,
};

const PEER_DM_SESSION = {
  role: "import" as const,
  userEmail: "care@chg.co.th",
  userDisplayName: "คุณแคร์",
  orgLevel: "DM",
  teamName: IMPORT_TEAM_CONSTRUCTION,
};

const OTHER_TEAM_SR_SESSION = {
  role: "import" as const,
  userEmail: "king@chg.co.th",
  userDisplayName: "คุณกิ่ง",
  orgLevel: "SR_MGR",
  teamName: IMPORT_TEAM_HOUSEHOLD,
};

const DESIGNER_SESSION = {
  role: "designer" as const,
  userEmail: "pete@chg.co.th",
  userDisplayName: "คุณพีท",
  orgLevel: "DIV",
  teamName: null,
};

const STAFF_DIRECTORY = [
  { email: "moo@chg.co.th", role: "import", orgLevel: "SR_MGR", teamName: IMPORT_TEAM_CONSTRUCTION, isActive: true },
  { email: "div1@chg.co.th", role: "import", orgLevel: "DIV", teamName: IMPORT_TEAM_CONSTRUCTION, isActive: true },
  { email: "bee@chg.co.th", role: "import", orgLevel: "DM", teamName: IMPORT_TEAM_CONSTRUCTION, isActive: true },
  { email: "care@chg.co.th", role: "import", orgLevel: "DM", teamName: IMPORT_TEAM_CONSTRUCTION, isActive: true },
  { email: "king@chg.co.th", role: "import", orgLevel: "SR_MGR", teamName: IMPORT_TEAM_HOUSEHOLD, isActive: true },
];

function makeDraft(overrides: Partial<DraftData> = {}): DraftData {
  return {
    key: "create:abc123",
    ownerEmail: "moo@chg.co.th",
    v: {
      pi: "PI-2026-001",
      brand: "Kassa",
      supplierSelect: "Supplier A (CN)",
      supplierOther: "",
      items: "12",
      sd1: "102",
    },
    files: [],
    d: "2026-12-16",
    t: "18:09",
    by: "คุณหมู",
    updatedAt: "2026-12-16T11:09:00.000Z",
    ...overrides,
  };
}

describe("Multi-Draft Create Job domain helpers", () => {
  it("generates unique create:* draft keys and classifies keys and roles correctly", () => {
    const k1 = createNewDraftKey();
    const k2 = createNewDraftKey();
    expect(k1.startsWith(CREATE_DRAFT_PREFIX)).toBe(true);
    expect(k2.startsWith(CREATE_DRAFT_PREFIX)).toBe(true);
    expect(k1).not.toBe(k2);
    expect(isCreateDraftKey(k1)).toBe(true);
    expect(isCreateDraftKey("create:admin")).toBe(true);
    expect(isCreateDraftKey("act:job-1:Info Checking")).toBe(false);
    expect(isCreateDraftKey("edit:job-1")).toBe(false);

    expect(isCreateDraftAuthorizedRole("import")).toBe(true);
    expect(isCreateDraftAuthorizedRole("mgmt")).toBe(true);
    expect(isCreateDraftAuthorizedRole("admin")).toBe(true);
    expect(isCreateDraftAuthorizedRole("designer")).toBe(false);
    expect(isCreateDraftAuthorizedRole("mdsg")).toBe(false);
    expect(isCreateDraftAuthorizedRole("evp")).toBe(false);
  });

  it("enforces per-user ownership for create drafts while allowing Admin full access", () => {
    const mooDraft = makeDraft({ key: "create:d1", ownerEmail: "moo@chg.co.th", by: "คุณหมู" });
    expect(canAccessCreateDraft(mooDraft, MOO_SESSION)).toBe(true);
    expect(canAccessCreateDraft(mooDraft, BEE_SESSION)).toBe(false);
    expect(canAccessCreateDraft(mooDraft, DESIGNER_SESSION)).toBe(false);
    expect(canAccessCreateDraft(mooDraft, ADMIN_SESSION)).toBe(true);

    // Case-insensitive email matching
    const upperDraft = makeDraft({ key: "create:d2", ownerEmail: "MOO@CHG.CO.TH" });
    expect(canAccessCreateDraft(upperDraft, MOO_SESSION)).toBe(true);
  });

  it("supports legacy create:<role> drafts without ownerEmail safely", () => {
    const legacyImport = makeDraft({
      key: "create:import",
      ownerEmail: null,
      by: "คุณหมู",
    });
    expect(canAccessCreateDraft(legacyImport, MOO_SESSION)).toBe(true);
    expect(canAccessCreateDraft(legacyImport, BEE_SESSION)).toBe(false);
    expect(canAccessCreateDraft(legacyImport, ADMIN_SESSION)).toBe(true);

    const legacyAdmin = makeDraft({
      key: "create:admin",
      ownerEmail: null,
      by: "Admin",
    });
    expect(canAccessCreateDraft(legacyAdmin, ADMIN_SESSION)).toBe(true);
    expect(canAccessCreateDraft(legacyAdmin, MOO_SESSION)).toBe(false);
  });

  it("leaves non-create drafts (act:*, edit:*) accessible across workflow steps", () => {
    const actDraft = makeDraft({ key: "act:job-1:Info Checking", ownerEmail: null });
    expect(canAccessCreateDraft(actDraft, DESIGNER_SESSION)).toBe(true);
    expect(canAccessCreateDraft(actDraft, BEE_SESSION)).toBe(true);
  });

  it("filters and sorts accessible create drafts newest first", () => {
    const drafts: Record<string, DraftData> = {
      "act:job-1:Drafting": makeDraft({ key: "act:job-1:Drafting" }),
      "create:old": makeDraft({
        key: "create:old",
        ownerEmail: "moo@chg.co.th",
        updatedAt: "2026-12-16T08:00:00.000Z",
      }),
      "create:new": makeDraft({
        key: "create:new",
        ownerEmail: "moo@chg.co.th",
        updatedAt: "2026-12-16T12:30:00.000Z",
      }),
      "create:other": makeDraft({
        key: "create:other",
        ownerEmail: "bee@chg.co.th",
        by: "คุณบี",
        updatedAt: "2026-12-16T15:00:00.000Z",
      }),
    };

    const mooList = listAccessibleCreateDrafts(drafts, MOO_SESSION);
    expect(mooList.map((d) => d.key)).toEqual(["create:new", "create:old"]);

    const adminList = listAccessibleCreateDrafts(drafts, ADMIN_SESSION);
    expect(adminList.map((d) => d.key)).toEqual(["create:other", "create:new", "create:old"]);
  });

  it("auto-summarizes draft display labels using Job No. first and supports sub-draft search", () => {
    const withJobNo = makeDraft({
      jobNo: "JOB2612170001",
      ownerEmail: "bee@chg.co.th",
      ownerName: "คุณบี",
      v: {
        pi: "",
        brand: "Kassa",
        supplierSelect: "Supplier A (CN)",
        supplierOther: "",
        items: "12",
        sd1: "102",
        subDraftCount: "2",
        "subDraft|0|label": "กล่องสี",
        "subDraft|0|url": "https://drive.example.com/box",
        "subDraft|0|note": "ขนาดใหญ่",
        "subDraft|1|label": "สติกเกอร์",
        "subDraft|1|url": "https://drive.example.com/stk",
        "subDraft|1|note": "",
      },
    });
    const summary = summarizeCreateDraft(withJobNo);
    expect(summary.title).toBe("JOB2612170001");
    expect(summary.jobNo).toBe("JOB2612170001");
    expect(summary.hasPi).toBe(false);
    expect(summary.ownerLabel).toBe("คุณบี");
    expect(summary.subDrafts).toHaveLength(2);
    expect(summary.subtitle).toContain("Kassa");
    expect(summary.subtitle).toContain("Supplier A (CN)");

    expect(matchesDraftSearch(withJobNo, "JOB2612170001")).toBe(true);
    expect(matchesDraftSearch(withJobNo, "กล่องสี")).toBe(true);
    expect(matchesDraftSearch(withJobNo, "ขนาดใหญ่")).toBe(true);
    expect(matchesDraftSearch(withJobNo, "102")).toBe(true);
    expect(matchesDraftSearch(withJobNo, "ไม่พบคำนี้")).toBe(false);
    expect(matchesDraftSearch(withJobNo, "", "bee@chg.co.th")).toBe(true);
    expect(matchesDraftSearch(withJobNo, "", "moo@chg.co.th")).toBe(false);

    const noPiOtherSup = summarizeCreateDraft(
      makeDraft({
        jobNo: null,
        v: {
          pi: "   ",
          brand: "Giants",
          supplierSelect: OTHER_SUPPLIER,
          supplierOther: "Shenzhen Best Co.",
          items: "5",
        },
      })
    );
    expect(noPiOtherSup.hasPi).toBe(false);
    expect(noPiOtherSup.supplier).toBe("Shenzhen Best Co.");
    expect(noPiOtherSup.subtitle).toContain("Giants");
    expect(noPiOtherSup.subtitle).toContain("Shenzhen Best Co.");
  });

  it("allows same-team supervisors (SR_MGR > DIV > DM), MGMT, and Admin while blocking peers and cross-team leaders", () => {
    const beeDraft = makeDraft({
      key: "create:bee-1",
      jobNo: "JOB2612170005",
      ownerEmail: "bee@chg.co.th",
      ownerName: "คุณบี",
      by: "คุณบี",
    });

    // Owner, same-team higher OrgLevel (DIV & SR_MGR), MGMT, Admin can access
    expect(canAccessCreateDraft(beeDraft, BEE_SESSION, STAFF_DIRECTORY)).toBe(true);
    expect(isDraftOwner(beeDraft, BEE_SESSION)).toBe(true);
    expect(canAccessCreateDraft(beeDraft, DIV_T1_SESSION, STAFF_DIRECTORY)).toBe(true);
    expect(isDraftOwner(beeDraft, DIV_T1_SESSION)).toBe(false);
    expect(canAccessCreateDraft(beeDraft, MOO_SESSION, STAFF_DIRECTORY)).toBe(true);
    expect(canAccessCreateDraft(beeDraft, MGMT_SESSION, STAFF_DIRECTORY)).toBe(true);
    expect(canAccessCreateDraft(beeDraft, ADMIN_SESSION, STAFF_DIRECTORY)).toBe(true);

    // Same-rank peer DM, cross-team SR_MGR, and Designer are strictly blocked
    expect(canAccessCreateDraft(beeDraft, PEER_DM_SESSION, STAFF_DIRECTORY)).toBe(false);
    expect(canAccessCreateDraft(beeDraft, OTHER_TEAM_SR_SESSION, STAFF_DIRECTORY)).toBe(false);
    expect(canAccessCreateDraft(beeDraft, DESIGNER_SESSION, STAFF_DIRECTORY)).toBe(false);

    // Subordinate cannot access supervisor's draft
    const mooDraft = makeDraft({
      key: "create:moo-1",
      ownerEmail: "moo@chg.co.th",
      ownerName: "คุณหมู",
      by: "คุณหมู",
    });
    expect(canAccessCreateDraft(mooDraft, DIV_T1_SESSION, STAFF_DIRECTORY)).toBe(false);
    expect(canAccessCreateDraft(mooDraft, BEE_SESSION, STAFF_DIRECTORY)).toBe(false);
  });

  it("detects dirty vs clean serialized form draft maps accurately", () => {
    const a: Record<string, string | boolean> = { pi: "PI-1", items: "12", "pkg|Color Box": true };
    const b: Record<string, string | boolean> = { "pkg|Color Box": true, items: "12", pi: "PI-1" };
    const c: Record<string, string | boolean> = { pi: "PI-2", items: "12", "pkg|Color Box": true };
    const d: Record<string, string | boolean> = { pi: "PI-1", items: "12" };

    expect(areSerializedDraftsEqual(a, b)).toBe(true);
    expect(areSerializedDraftsEqual(a, c)).toBe(false);
    expect(areSerializedDraftsEqual(a, d)).toBe(false);
  });
});
