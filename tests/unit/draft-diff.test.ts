import { describe, expect, it } from "vitest";
import {
  diffCreateDraftValues,
  parseDraftEditLogs,
  parseSubDraftsFromValues,
} from "@/lib/domain/draft-diff";

describe("Draft diff and edit log helpers", () => {
  it("parses structured subDrafts and gracefully falls back to legacy folder keys", () => {
    const structured = parseSubDraftsFromValues({
      subDraftCount: "2",
      "subDraft|0|label": "Color Box",
      "subDraft|0|url": "https://drive.example.com/box",
      "subDraft|0|note": "รุ่น 12 ชิ้น",
      "subDraft|1|label": "Sticker",
      "subDraft|1|url": "https://drive.example.com/sticker",
      "subDraft|1|note": "",
    });
    expect(structured).toEqual([
      { label: "Color Box", url: "https://drive.example.com/box", note: "รุ่น 12 ชิ้น" },
      { label: "Sticker", url: "https://drive.example.com/sticker", note: "" },
    ]);

    const legacyMulti = parseSubDraftsFromValues({
      folderCount: "2",
      "folder|0": "https://drive.example.com/a",
      "folder|1": "https://drive.example.com/b",
    });
    expect(legacyMulti).toEqual([
      { label: "ร่างย่อย 1", url: "https://drive.example.com/a", note: "" },
      { label: "ร่างย่อย 2", url: "https://drive.example.com/b", note: "" },
    ]);

    const legacySingle = parseSubDraftsFromValues({
      folder: "https://drive.example.com/only",
    });
    expect(legacySingle).toEqual([
      { label: "ร่างย่อย 1", url: "https://drive.example.com/only", note: "" },
    ]);
  });

  it("produces readable Thai diff lines when draft fields or sub-drafts change", () => {
    const before: Record<string, string | boolean> = {
      pi: "",
      piDate: "",
      bu: "TWD",
      supplierSelect: "Supplier A (CN)",
      supplierOther: "",
      brand: "Kassa",
      items: "12",
      sd1: "102",
      sd2: "",
      sd3: "",
      pattern: "3",
      license: "ไม่มี",
      designer: "คุณพีท",
      brief: "Y",
      "pkg|Color Box": true,
      subDraftCount: "1",
      "subDraft|0|label": "ร่างหลัก",
      "subDraft|0|url": "https://drive.example.com/1",
      "subDraft|0|note": "",
    };

    expect(diffCreateDraftValues(before, { ...before })).toEqual([]);

    const after: Record<string, string | boolean> = {
      ...before,
      pi: "SUP-PI-99",
      brand: "Giants",
      items: "24",
      "pkg|Sticker": true,
      subDraftCount: "2",
      "subDraft|0|label": "ร่างหลัก",
      "subDraft|0|url": "https://drive.example.com/1",
      "subDraft|0|note": "อัปเดตขนาด",
      "subDraft|1|label": "สติกเกอร์ มอก.",
      "subDraft|1|url": "https://drive.example.com/2",
      "subDraft|1|note": "ติดด้านข้าง",
    };

    const changes = diffCreateDraftValues(before, after);
    expect(changes.some((line) => line.includes("PI Number") && line.includes("SUP-PI-99"))).toBe(true);
    expect(changes.some((line) => line.includes("House Brand") && line.includes("Kassa") && line.includes("Giants"))).toBe(true);
    expect(changes.some((line) => line.includes("No. of items") && line.includes("24"))).toBe(true);
    expect(changes.some((line) => line.includes("Package Design") && line.includes("Sticker"))).toBe(true);
    expect(changes.some((line) => line.includes("ร่างย่อย"))).toBe(true);
  });

  it("safely parses valid draft edit logs and drops malformed records", () => {
    const parsed = parseDraftEditLogs([
      {
        d: "2026-12-17",
        t: "10:15",
        by: "admin",
        user: "Admin",
        email: "admin@chg.co.th",
        ch: ["House Brand: Kassa → Giants"],
      },
      { bad: true },
      null,
    ]);
    expect(parsed).toEqual([
      {
        d: "2026-12-17",
        t: "10:15",
        by: "admin",
        user: "Admin",
        email: "admin@chg.co.th",
        ch: ["House Brand: Kassa → Giants"],
      },
    ]);
    expect(parseDraftEditLogs("not-an-array")).toEqual([]);
  });
});
