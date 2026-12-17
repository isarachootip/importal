import { describe, expect, it } from "vitest";
import { formatDraftChipLabel, formatDraftChipTooltip } from "@/lib/domain/draft-display";
import type { DraftData } from "@/lib/domain/job-types";

function makeDraft(overrides: Partial<DraftData> = {}): DraftData {
  return {
    key: "create:draft-1",
    jobNo: "JOB2612170016",
    ownerEmail: "chai@chg.co.th",
    ownerName: "ชาย",
    v: {
      pi: "",
      brand: "Kassa",
      supplierSelect: "Supplier A (CN)",
      supplierOther: "",
      items: "12",
      sd1: "102",
    },
    files: [],
    d: "2026-12-17",
    t: "11:09",
    by: "ชาย",
    updatedAt: "2026-12-17T04:09:00.000Z",
    ...overrides,
  };
}

describe("Draft chip display helpers", () => {
  it("returns only the Job No. when present, falling back to PI or placeholder", () => {
    expect(formatDraftChipLabel(makeDraft())).toBe("JOB2612170016");
    expect(
      formatDraftChipLabel(makeDraft({ jobNo: null, v: { pi: "PI-2026-099" } }))
    ).toBe("PI-2026-099");
    expect(
      formatDraftChipLabel(makeDraft({ jobNo: null, v: { pi: "" } }))
    ).toBe("ยังไม่ระบุ PI");
  });

  it("formats a rich multi-line tooltip with details, sub-draft count, PI, and foreign owner", () => {
    const draft = makeDraft({
      v: {
        pi: "PI-2026-008",
        brand: "Kassa",
        supplierSelect: "Supplier A (CN)",
        items: "12",
        subDraftCount: "2",
        "subDraft|0|label": "Color Box",
        "subDraft|0|url": "https://example.com/1",
        "subDraft|0|note": "",
        "subDraft|1|label": "Sticker",
        "subDraft|1|url": "https://example.com/2",
        "subDraft|1|note": "",
      },
    });

    const ownTip = formatDraftChipTooltip(draft, false);
    expect(ownTip).toContain("JOB2612170016");
    expect(ownTip).toContain("PI: PI-2026-008");
    expect(ownTip).toContain("2 ร่างย่อย");
    expect(ownTip).toContain("Kassa · Supplier A (CN) · 12 items");
    expect(ownTip).toContain("11:09 น.");
    expect(ownTip).toContain("ล่าสุดโดย ชาย");
    expect(ownTip).not.toContain("เจ้าของร่าง:");

    const foreignTip = formatDraftChipTooltip(draft, true);
    expect(foreignTip).toContain("เจ้าของร่าง: ชาย");
  });
});
