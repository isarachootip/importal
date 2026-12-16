import { describe, expect, it } from "vitest";
import { OTHER_SUPPLIER } from "@/lib/domain/aw-constants";
import {
  areSerializedDraftsEqual,
  canAccessCreateDraft,
  CREATE_DRAFT_PREFIX,
  createNewDraftKey,
  isCreateDraftAuthorizedRole,
  isCreateDraftKey,
  listAccessibleCreateDrafts,
  summarizeCreateDraft,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";

const ADMIN_SESSION = {
  role: "admin" as const,
  userEmail: "admin@chg.co.th",
  userDisplayName: "Admin",
};

const MOO_SESSION = {
  role: "import" as const,
  userEmail: "moo@chg.co.th",
  userDisplayName: "คุณหมู",
};

const BEE_SESSION = {
  role: "import" as const,
  userEmail: "bee@chg.co.th",
  userDisplayName: "คุณบี",
};

const DESIGNER_SESSION = {
  role: "designer" as const,
  userEmail: "pete@chg.co.th",
  userDisplayName: "คุณพีท",
};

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

  it("auto-summarizes draft display labels cleanly including empty PI and custom supplier", () => {
    const withPi = summarizeCreateDraft(makeDraft());
    expect(withPi.title).toBe("PI-2026-001");
    expect(withPi.hasPi).toBe(true);
    expect(withPi.supplier).toBe("Supplier A (CN)");
    expect(withPi.brand).toBe("Kassa");
    expect(withPi.items).toBe(12);
    expect(withPi.subtitle).toContain("Kassa");
    expect(withPi.subtitle).toContain("Supplier A (CN)");
    expect(withPi.subtitle).toContain("12 items");

    const noPiOtherSup = summarizeCreateDraft(
      makeDraft({
        v: {
          pi: "   ",
          brand: "Giants",
          supplierSelect: OTHER_SUPPLIER,
          supplierOther: "Shenzhen Best Co.",
          items: "5",
        },
      })
    );
    expect(noPiOtherSup.title).toBe("ยังไม่ระบุ PI");
    expect(noPiOtherSup.hasPi).toBe(false);
    expect(noPiOtherSup.supplier).toBe("Shenzhen Best Co.");
    expect(noPiOtherSup.subtitle).toContain("Giants");
    expect(noPiOtherSup.subtitle).toContain("Shenzhen Best Co.");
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
