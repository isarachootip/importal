import { describe, expect, it } from "vitest";
import {
  buildInitialFormValues,
  deserializeFormDraft,
  serializeFormDraft,
  validateAndBuildApiPayload,
} from "@/components/forms/job-form-helpers";
import {
  formatFolderLinksForText,
  formatSubDraftsForText,
  resolveFolderLinks,
  resolveSubDrafts,
  toOpenableHttpUrl,
  validateFolderLinks,
  validateSubDrafts,
} from "@/lib/domain/folder-links";
import { JobFormSchema } from "@/lib/validations/aw-schemas";

const BASE_PAYLOAD = {
  pi: "SUP-PI-2026-001",
  piDate: "2026-12-16",
  bu: "TWD" as const,
  supplier: "Supplier A (CN)",
  brand: "Kassa",
  pattern: 3,
  sdepts: [102],
  items: 12,
  license: "ไม่มี" as const,
  designer: "คุณพีท",
  brief: "Y" as const,
  packages: ["Color Box"],
};

describe("Multiple Share Folder links per PI", () => {
  it("resolves folder links from folderUrls with fallback to legacy single folder", () => {
    expect(
      resolveFolderLinks("https://drive.example.com/1", [
        "https://drive.example.com/1",
        "https://drive.example.com/2",
      ])
    ).toEqual(["https://drive.example.com/1", "https://drive.example.com/2"]);

    expect(resolveFolderLinks("https://drive.example.com/legacy", [])).toEqual([
      "https://drive.example.com/legacy",
    ]);

    expect(resolveFolderLinks("https://drive.example.com/legacy", undefined)).toEqual([
      "https://drive.example.com/legacy",
    ]);

    expect(resolveFolderLinks("   ", [])).toEqual([]);
  });

  it("validates multiple folder links, trims blanks, and rejects invalid or duplicate URLs", () => {
    expect(
      validateFolderLinks([
        "  https://drive.example.com/PI2612160001/v1  ",
        "",
        "https://drive.example.com/PI2612160001/v2",
      ])
    ).toEqual({
      folders: [
        "https://drive.example.com/PI2612160001/v1",
        "https://drive.example.com/PI2612160001/v2",
      ],
    });

    const emptyRes = validateFolderLinks(["", "   "]);
    expect("err" in emptyRes).toBe(true);

    const invalidRes = validateFolderLinks([
      "https://drive.example.com/v1",
      "not-a-url",
    ]);
    expect("err" in invalidRes).toBe(true);
    if ("err" in invalidRes) {
      expect(invalidRes.err).toContain("2");
    }

    const dupRes = validateFolderLinks([
      "https://drive.example.com/v1",
      "https://drive.example.com/v1",
    ]);
    expect("err" in dupRes).toBe(true);
  });

  it("formats folder links cleanly for plain text / Excel / edit logs", () => {
    expect(formatFolderLinksForText(["https://drive.example.com/v1"])).toBe(
      "https://drive.example.com/v1"
    );
    expect(
      formatFolderLinksForText([
        "https://drive.example.com/v1",
        "https://drive.example.com/v2",
      ])
    ).toBe("https://drive.example.com/v1\nhttps://drive.example.com/v2");
  });

  it("accepts both multi-link folders[] and legacy single folder in JobFormSchema", () => {
    const multi = JobFormSchema.safeParse({
      ...BASE_PAYLOAD,
      folders: [
        "https://drive.example.com/PI2612160001/draft1",
        "https://drive.example.com/PI2612160001/draft2",
      ],
    });
    expect(multi.success).toBe(true);
    if (multi.success) {
      expect(multi.data.folder).toBe("https://drive.example.com/PI2612160001/draft1");
      expect(multi.data.folders).toEqual([
        "https://drive.example.com/PI2612160001/draft1",
        "https://drive.example.com/PI2612160001/draft2",
      ]);
    }

    const legacy = JobFormSchema.safeParse({
      ...BASE_PAYLOAD,
      folder: "https://drive.example.com/PI2612160001",
    });
    expect(legacy.success).toBe(true);
    if (legacy.success) {
      expect(legacy.data.folder).toBe("https://drive.example.com/PI2612160001");
      expect(legacy.data.folders).toEqual(["https://drive.example.com/PI2612160001"]);
    }

    const dupFail = JobFormSchema.safeParse({
      ...BASE_PAYLOAD,
      folders: [
        "https://drive.example.com/PI2612160001/draft1",
        "https://drive.example.com/PI2612160001/draft1",
      ],
    });
    expect(dupFail.success).toBe(false);

    const missingFail = JobFormSchema.safeParse({
      ...BASE_PAYLOAD,
    });
    expect(missingFail.success).toBe(false);
  });

  it("serializes and deserializes structured sub-drafts and supports legacy drafts", () => {
    const base = buildInitialFormValues("2026-12-16");
    const filled = {
      ...base,
      pi: "SUP-PI-2026-001",
      piDate: "2026-12-16",
      sd1: "102",
      brief: "Y" as const,
      subDrafts: [
        { label: "กล่องสี", url: "https://drive.example.com/PI2612160001/draft1", note: "แพ็ค 6" },
        { label: "สติกเกอร์", url: "https://drive.example.com/PI2612160001/draft2", note: "" },
      ],
    };

    const raw = serializeFormDraft(filled);
    const restored = deserializeFormDraft(raw, base);
    expect(restored.subDrafts).toEqual(filled.subDrafts);

    const legacyRestored = deserializeFormDraft(
      { folder: "https://drive.example.com/legacy-draft" },
      base
    );
    expect(legacyRestored.subDrafts).toEqual([
      { label: "ร่างย่อย 1", url: "https://drive.example.com/legacy-draft", note: "" },
    ]);

    const checked = validateAndBuildApiPayload(filled);
    expect("data" in checked).toBe(true);
    if ("data" in checked && checked.data) {
      expect(checked.data.folder).toBe("https://drive.example.com/PI2612160001/draft1");
      expect(checked.data.folders).toEqual([
        "https://drive.example.com/PI2612160001/draft1",
        "https://drive.example.com/PI2612160001/draft2",
      ]);
      expect(checked.data.subDrafts).toEqual(filled.subDrafts);
    }
  });

  it("resolves, validates, and formats structured sub-drafts with legacy fallback", () => {
    const resolvedLegacy = resolveSubDrafts("https://drive.example.com/1", [
      "https://drive.example.com/1",
      "https://drive.example.com/2",
    ]);
    expect(resolvedLegacy).toEqual([
      { label: "ร่างย่อย 1", url: "https://drive.example.com/1", note: "" },
      { label: "ร่างย่อย 2", url: "https://drive.example.com/2", note: "" },
    ]);

    const valid = validateSubDrafts([
      { label: "  Color Box  ", url: " https://drive.example.com/a ", note: " 12 ชิ้น " },
      { label: "", url: "", note: "" },
      { label: "", url: "https://drive.example.com/b", note: "" },
    ]);
    expect(valid).toEqual({
      subDrafts: [
        { label: "Color Box", url: "https://drive.example.com/a", note: "12 ชิ้น" },
        { label: "ร่างย่อย 2", url: "https://drive.example.com/b", note: "" },
      ],
      folders: ["https://drive.example.com/a", "https://drive.example.com/b"],
    });

    const missingUrl = validateSubDrafts([
      { label: "มีชื่อแต่ไม่มีลิงก์", url: "", note: "" },
    ]);
    expect("err" in missingUrl).toBe(true);

    expect(
      formatSubDraftsForText([
        { label: "Color Box", url: "https://drive.example.com/a", note: "12 ชิ้น" },
      ])
    ).toBe("Color Box: https://drive.example.com/a (12 ชิ้น)");

    const schemaOk = JobFormSchema.safeParse({
      ...BASE_PAYLOAD,
      subDrafts: [
        { label: "Color Box", url: "https://drive.example.com/a", note: "12 ชิ้น" },
      ],
    });
    expect(schemaOk.success).toBe(true);
    if (schemaOk.success) {
      expect(schemaOk.data.folder).toBe("https://drive.example.com/a");
      expect(schemaOk.data.subDrafts).toEqual([
        { label: "Color Box", url: "https://drive.example.com/a", note: "12 ชิ้น" },
      ]);
    }
  });

  it("returns a safe openable URL only for valid http/https links", () => {
    expect(
      toOpenableHttpUrl("  https://docs.google.com/document/d/18lbZtYv/edit?tab=t.0  ")
    ).toBe("https://docs.google.com/document/d/18lbZtYv/edit?tab=t.0");
    expect(toOpenableHttpUrl("http://intranet.chg.co.th/folder/PI2612160001")).toBe(
      "http://intranet.chg.co.th/folder/PI2612160001"
    );
    expect(toOpenableHttpUrl("")).toBeNull();
    expect(toOpenableHttpUrl("   ")).toBeNull();
    expect(toOpenableHttpUrl("javascript:alert(1)")).toBeNull();
    expect(toOpenableHttpUrl("docs.google.com/document/d/123")).toBeNull();
    expect(toOpenableHttpUrl("https://has space.example.com")).toBeNull();
    expect(toOpenableHttpUrl("https://")).toBeNull();
  });
});
