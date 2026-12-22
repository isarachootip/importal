import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { computeOverallDashboard } from "@/lib/domain/dashboard-overall";
import { generateDemoJobs } from "@/lib/domain/demo-generator";
import { resolveEventRecipientsFromStaff, getFallbackDirectoryUsers } from "@/lib/domain/email-recipients";
import { buildJobsReportXlsx } from "@/lib/domain/excel-exporter";
import type { JobRecord } from "@/lib/domain/job-types";
import { curStatus, curSub, dateOfMark, isOpenJob, slaOf, totalSla } from "@/lib/domain/sla-engine";
import { applyUpdateReleaseSo } from "@/lib/domain/workflow-release-so";
import { applyJobTransition } from "@/lib/domain/workflow-transitions";
import { HOL_DEFAULT } from "@/lib/domain/working-days";
import { TransitionActionSchema } from "@/lib/validations/aw-schemas";

const HOL = new Set<string>(HOL_DEFAULT);

function makeInProductionJob(): JobRecord {
  return {
    id: "J-SO-1",
    jobNo: "JOB2611020099",
    pi: "SUP-2611-099",
    piDate: "2026-11-02",
    bu: "TWD",
    supplier: "Supplier A (CN)",
    brand: "Kassa",
    pattern: 2,
    sdept: 102,
    sdepts: [102],
    folder: "https://drive.example.com/JOB2611020099",
    folders: ["https://drive.example.com/JOB2611020099"],
    items: 10,
    license: "ไม่มี",
    packages: ["Color Box"],
    importer: "คุณบีม",
    designer: "คุณพีท",
    brief: "N",
    photo: false,
    leadtime: 45,
    poNumber: "PO-2026-999",
    skuFile: "SKU_JOB2611020099.xlsx",
    history: [
      { sub: "Info Checking", d: "2026-11-03", by: "import", act: "Create Job", note: "", mark: "create" },
      { sub: "Drafting", d: "2026-11-04", by: "designer", act: "Confirm Info", note: "", mark: "info" },
      { sub: "Send to Factory", d: "2026-11-12", by: "designer", act: "Submit Final AW", note: "", mark: "final" },
      { sub: "In Production", d: "2026-11-13", by: "import", act: "Send to Factory", note: "" },
    ],
    edits: [],
    files: [{ name: "SKU_JOB2611020099.xlsx", by: "import", d: "2026-11-13" }],
    skus: [
      { sku: "8850001", created: "2026-10-20", gr: null },
      { sku: "8850002", created: "2026-10-20", gr: null },
    ],
  };
}

describe("Release SO (Step 5) workflow, SLA, validation, notifications & export", () => {
  it("transitions In Production -> Release SO -> Goods Received and splits SLA cleanly", () => {
    const prodJob = makeInProductionJob();
    expect(slaOf(prodJob)).toBe(45);
    expect(totalSla(prodJob)).toBe(94);

    const released = applyJobTransition(prodJob, {
      kind: "releaseSo",
      actorRole: "import",
      today: "2026-12-10",
      soNumber: "SO-2026-0888",
      soReleasedDate: "2026-12-09",
      linkUrl: "https://drive.example.com/so-doc",
      uploadedFiles: [],
      note: "ปล่อยตู้รอบแรกเรียบร้อย",
    });

    expect(released.nextSub).toBe("Release SO");
    expect(released.notifyEventKey).toBe("Release SO");
    expect(curStatus(released.job)).toBe("Release SO");
    expect(curSub(released.job)).toBe("Release SO");
    expect(isOpenJob(released.job)).toBe(true);
    expect(slaOf(released.job)).toBe(20);
    expect(totalSla(released.job)).toBe(94);
    expect(released.job.soNumber).toBe("SO-2026-0888");
    expect(released.job.soReleasedDate).toBe("2026-12-09");
    expect(dateOfMark(released.job, "releaseSo")).toBe("2026-12-10");
    expect(released.job.files.some((f) => f.link && f.name === "https://drive.example.com/so-doc")).toBe(true);

    const gr = applyJobTransition(released.job, {
      kind: "grSync",
      actorRole: "system",
      today: "2026-12-22",
    });
    expect(gr.nextSub).toBe("Goods Received");
    expect(curStatus(gr.job)).toBe("Goods Received");
    expect(gr.job.skus.some((s) => s.gr === "2026-12-22")).toBe(true);
  });

  it("allows fallback grSync directly from In Production if API arrives before Release SO", () => {
    const prodJob = makeInProductionJob();
    const gr = applyJobTransition(prodJob, {
      kind: "grSync",
      actorRole: "system",
      today: "2026-12-20",
    });
    expect(gr.nextSub).toBe("Goods Received");
    expect(gr.job.history.at(-1)?.note).toContain("ยังไม่ได้กด Release SO");
  });

  it("blocks releaseSo when job is not in In Production and supports updateReleaseSo audit changes", () => {
    const prodJob = makeInProductionJob();
    const released = applyJobTransition(prodJob, {
      kind: "releaseSo",
      actorRole: "import",
      today: "2026-12-10",
      soNumber: "SO-2026-0001",
      soReleasedDate: "2026-12-10",
      uploadedFiles: [],
      note: "",
    }).job;

    expect(() =>
      applyJobTransition(released, {
        kind: "releaseSo",
        actorRole: "import",
        today: "2026-12-11",
        soNumber: "SO-DUP",
        uploadedFiles: [],
        note: "",
      })
    ).toThrow(/In Production/);

    const updated = applyUpdateReleaseSo(released, {
      kind: "updateReleaseSo",
      actorRole: "import",
      today: "2026-12-11",
      soNumber: "SO-2026-0002",
      soReleasedDate: "2026-12-09",
      note: "แก้เลข SO ผิด",
    });
    expect(updated.job.soNumber).toBe("SO-2026-0002");
    expect(updated.job.soReleasedDate).toBe("2026-12-09");
    expect(updated.changes).toHaveLength(3);
  });

  it("validates releaseSo and updateReleaseSo schemas, notifies MDSG/Designer + Import lead, and exports SO data", async () => {
    const parsedRelease = TransitionActionSchema.safeParse({
      kind: "releaseSo",
      soNumber: "SO-2026-123",
      soReleasedDate: "2026-12-22",
      linkUrl: "",
      uploadedFiles: [],
      note: "ok",
    });
    expect(parsedRelease.success).toBe(true);

    const parsedUpdate = TransitionActionSchema.safeParse({
      kind: "updateReleaseSo",
      soNumber: "SO-2026-124",
      soReleasedDate: "2026-12-21",
      note: "typo",
    });
    expect(parsedUpdate.success).toBe(true);

    const job = makeInProductionJob();
    const staff = getFallbackDirectoryUsers();
    const rec = resolveEventRecipientsFromStaff(job, "Release SO", staff);
    expect(rec.to).toContain(job.designer);
    expect(rec.to.some((t) => t.startsWith("MDSG"))).toBe(true);
    expect(rec.cc).toContain(job.importer);

    const demoJobs = generateDemoJobs("2026-12-22", HOL);
    const overall = computeOverallDashboard(demoJobs, "2026-12-22", HOL);
    expect(overall.releaseSoCount).toBe(1);
    expect(overall.statusRows.find((r) => r.s === "Release SO")?.n).toBe(1);

    const buf = await buildJobsReportXlsx(demoJobs, "2026-12-22", HOL, "ทั้งหมด");
    const zip = await JSZip.loadAsync(buf);
    const sheet2Xml = await zip.file("xl/worksheets/sheet2.xml")?.async("string");
    const sheet3Xml = await zip.file("xl/worksheets/sheet3.xml")?.async("string");
    expect(sheet2Xml).toContain("SO Number");
    expect(sheet2Xml).toContain("SO-2026-0412");
    expect(sheet3Xml).toContain("ปล่อยตู้");
  });
});
