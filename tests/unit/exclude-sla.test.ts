import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { computeDesignerDashboard } from "@/lib/domain/dashboard-designer";
import { computeImprovementDashboard } from "@/lib/domain/dashboard-improvement";
import { computeOverallDashboard } from "@/lib/domain/dashboard-overall";
import { generateDemoJobs } from "@/lib/domain/demo-generator";
import { buildJobsReportXlsx } from "@/lib/domain/excel-exporter";
import {
  applyUpdateExcludeSla,
  computeExcludeSlaSummary,
  EXCLUDE_SLA_OTHER,
  EXCLUDE_SLA_REMARKS,
  filterJobsByExcludeSla,
  formatExcludeSlaRemark,
} from "@/lib/domain/exclude-sla";
import type { JobRecord } from "@/lib/domain/job-types";
import { applyJobTransition } from "@/lib/domain/workflow-transitions";
import { HOL_DEFAULT } from "@/lib/domain/working-days";
import { TransitionActionSchema } from "@/lib/validations/aw-schemas";

const HOL = new Set<string>(HOL_DEFAULT);

function makeJob(overrides: Partial<JobRecord> = {}): JobRecord {
  return {
    id: "J-TEST-1",
    jobNo: "JOB2612010001",
    pi: "PI-2612-001",
    piDate: "2026-08-01",
    bu: "TWD",
    supplier: "Supplier A (CN)",
    brand: "Kassa",
    pattern: 2,
    sdept: 102,
    sdepts: [102],
    folder: "https://drive.example.com/test",
    folders: ["https://drive.example.com/test"],
    items: 10,
    license: "ไม่มี",
    packages: ["Color Box"],
    importer: "คุณหมู",
    designer: "คุณพีท",
    brief: "N",
    photo: false,
    leadtime: 55,
    history: [
      { sub: "Info Checking", d: "2026-08-02", by: "import", act: "Create", note: "", mark: "create" },
      { sub: "Drafting", d: "2026-08-03", by: "designer", act: "Confirm", note: "", mark: "info" },
      { sub: "Send to Factory", d: "2026-08-10", by: "designer", act: "Final AW", note: "", mark: "final" },
      { sub: "In Production", d: "2026-08-11", by: "import", act: "Send Factory", note: "" },
    ],
    edits: [],
    files: [],
    skus: [{ sku: "1000001", created: "2026-08-01", gr: null }],
    ...overrides,
  };
}

describe("Exclude SLA Remark domain helpers", () => {
  it("formats standard remarks, 'อื่นๆ' with detail, and empty remarks", () => {
    expect(formatExcludeSlaRemark(null, null)).toBe("");
    expect(formatExcludeSlaRemark("QC ไม่ผ่าน", null)).toBe("QC ไม่ผ่าน");
    expect(formatExcludeSlaRemark("QC ไม่ผ่าน", "ignored note")).toBe("QC ไม่ผ่าน");
    expect(formatExcludeSlaRemark(EXCLUDE_SLA_OTHER, "รอเปลี่ยนแม่พิมพ์")).toBe("อื่นๆ: รอเปลี่ยนแม่พิมพ์");
    expect(formatExcludeSlaRemark(EXCLUDE_SLA_OTHER, "  ")).toBe("อื่นๆ");
  });

  it("filters out jobs matching selected Exclude SLA Remarks and updates all 3 Dashboard sections", () => {
    const baseJobs = generateDemoJobs("2026-12-22", HOL).map((j, idx) => {
      if (idx === 12) return { ...j, excludeSlaRemark: "สินค้าพิเศษ Leadtime เกิน 55 วัน" };
      if (idx === 13) return { ...j, excludeSlaRemark: "มอก.ไม่ผ่าน" };
      if (idx === 14) return { ...j, excludeSlaRemark: "QC ไม่ผ่าน" };
      return { ...j, excludeSlaRemark: null, excludeSlaNote: null };
    });

    expect(filterJobsByExcludeSla(baseJobs, [])).toHaveLength(baseJobs.length);

    const withoutQc = filterJobsByExcludeSla(baseJobs, ["QC ไม่ผ่าน"]);
    expect(withoutQc).toHaveLength(baseJobs.length - 1);
    expect(withoutQc.some((j) => j.excludeSlaRemark === "QC ไม่ผ่าน")).toBe(false);

    const withoutTwo = filterJobsByExcludeSla(baseJobs, ["QC ไม่ผ่าน", "มอก.ไม่ผ่าน"]);
    expect(withoutTwo).toHaveLength(baseJobs.length - 2);

    const ovAll = computeOverallDashboard(baseJobs, "2026-12-22", HOL);
    const ovFiltered = computeOverallDashboard(withoutQc, "2026-12-22", HOL);
    expect(ovFiltered.totalPi).toBe(ovAll.totalPi - 1);
    expect(ovFiltered.grCount).toBe(ovAll.grCount - 1);

    const dsAll = computeDesignerDashboard(baseJobs, "2026-12-22", HOL);
    const dsFiltered = computeDesignerDashboard(withoutTwo, "2026-12-22", HOL);
    expect(dsFiltered.awDoneCount).toBeLessThan(dsAll.awDoneCount);

    const impFiltered = computeImprovementDashboard(withoutQc, "2026-12-22", HOL);
    expect(impFiltered.departments.length).toBeGreaterThan(0);
  });

  it("computes pre-exclusion summary with accurate counts and active exclusion flags", () => {
    const jobs = [
      makeJob({ id: "1", excludeSlaRemark: "QC ไม่ผ่าน" }),
      makeJob({ id: "2", excludeSlaRemark: "QC ไม่ผ่าน" }),
      makeJob({ id: "3", excludeSlaRemark: "สินค้า Seasonal" }),
      makeJob({ id: "4", excludeSlaRemark: null }),
    ];

    const summary = computeExcludeSlaSummary(jobs, ["QC ไม่ผ่าน"]);
    expect(summary.totalJobs).toBe(4);
    expect(summary.totalTagged).toBe(3);
    expect(summary.totalExcluded).toBe(2);
    expect(summary.rows).toHaveLength(EXCLUDE_SLA_REMARKS.length);

    const qcRow = summary.rows.find((r) => r.remark === "QC ไม่ผ่าน");
    const seasonalRow = summary.rows.find((r) => r.remark === "สินค้า Seasonal");
    expect(qcRow).toEqual({ remark: "QC ไม่ผ่าน", count: 2, isExcluded: true });
    expect(seasonalRow).toEqual({ remark: "สินค้า Seasonal", count: 1, isExcluded: false });
  });

  it("updates Exclude SLA Remark in editable stages, creates audit changes, and rejects early stages", () => {
    const inProd = makeJob();
    const res1 = applyUpdateExcludeSla(inProd, {
      excludeSlaRemark: "QC ไม่ผ่าน",
      excludeSlaNote: "ignored",
    });
    expect(res1.job.excludeSlaRemark).toBe("QC ไม่ผ่าน");
    expect(res1.job.excludeSlaNote).toBeNull();
    expect(res1.changes).toEqual(["Exclude SLA Remark: ไม่มี → QC ไม่ผ่าน"]);

    const res2 = applyUpdateExcludeSla(res1.job, {
      excludeSlaRemark: EXCLUDE_SLA_OTHER,
      excludeSlaNote: "ติดปัญหาท่าเรือ",
    });
    expect(res2.job.excludeSlaRemark).toBe("อื่นๆ");
    expect(res2.job.excludeSlaNote).toBe("ติดปัญหาท่าเรือ");
    expect(res2.changes).toEqual(["Exclude SLA Remark: QC ไม่ผ่าน → อื่นๆ: ติดปัญหาท่าเรือ"]);

    const res3 = applyUpdateExcludeSla(res2.job, {
      excludeSlaRemark: null,
      excludeSlaNote: "",
    });
    expect(res3.job.excludeSlaRemark).toBeNull();
    expect(res3.job.excludeSlaNote).toBeNull();
    expect(res3.changes).toEqual(["Exclude SLA Remark: อื่นๆ: ติดปัญหาท่าเรือ → ไม่มี"]);

    const draftingJob = makeJob({
      history: [{ sub: "Drafting", d: "2026-08-03", by: "designer", act: "Draft", note: "" }],
    });
    expect(() =>
      applyUpdateExcludeSla(draftingJob, { excludeSlaRemark: "QC ไม่ผ่าน", excludeSlaNote: "" })
    ).toThrow();
  });

  it("saves optional Exclude SLA Remark during Send to Factory transition", () => {
    const sendFactoryJob = makeJob({
      history: [
        { sub: "Info Checking", d: "2026-08-02", by: "import", act: "Create", note: "", mark: "create" },
        { sub: "Send to Factory", d: "2026-08-10", by: "designer", act: "Final AW", note: "", mark: "final" },
      ],
    });

    const result = applyJobTransition(sendFactoryJob, {
      kind: "factory",
      actorRole: "import",
      today: "2026-08-11",
      leadtime: 70,
      poNumber: "PO-2026-999",
      skuFileName: "SKU.xlsx",
      skus: [{ sku: "1000001", created: "2026-08-01", gr: null }],
      excludeSlaRemark: "สินค้าพิเศษ Leadtime เกิน 55 วัน",
      excludeSlaNote: "",
      note: "",
    });

    expect(result.job.leadtime).toBe(70);
    expect(result.job.excludeSlaRemark).toBe("สินค้าพิเศษ Leadtime เกิน 55 วัน");
    expect(result.job.excludeSlaNote).toBeNull();
  });

  it("validates Exclude SLA Remark Zod schemas at API boundary", () => {
    expect(
      TransitionActionSchema.safeParse({
        kind: "updateExcludeSla",
        excludeSlaRemark: "QC ไม่ผ่าน",
        excludeSlaNote: "",
      }).success
    ).toBe(true);

    expect(
      TransitionActionSchema.safeParse({
        kind: "updateExcludeSla",
        excludeSlaRemark: "อื่นๆ",
        excludeSlaNote: "   ",
      }).success
    ).toBe(false);

    expect(
      TransitionActionSchema.safeParse({
        kind: "updateExcludeSla",
        excludeSlaRemark: "เหตุผลมั่ว",
        excludeSlaNote: "",
      }).success
    ).toBe(false);

    expect(
      TransitionActionSchema.safeParse({
        kind: "updateExcludeSla",
        excludeSlaRemark: null,
        excludeSlaNote: "",
      }).success
    ).toBe(true);
  });

  it("includes Exclude SLA Remark column and formatted values in Excel export", async () => {
    const jobs = [
      makeJob({ id: "1", jobNo: "JOB2612010001", excludeSlaRemark: "QC ไม่ผ่าน" }),
      makeJob({ id: "2", jobNo: "JOB2612010002", excludeSlaRemark: "อื่นๆ", excludeSlaNote: "รอทดสอบแล็บ" }),
    ];
    const buf = await buildJobsReportXlsx(jobs, "2026-12-22", HOL, "ทั้งหมด");
    const zip = await JSZip.loadAsync(buf);
    const sheet2Xml = await zip.file("xl/worksheets/sheet2.xml")?.async("string");
    expect(sheet2Xml).toBeDefined();
    expect(sheet2Xml).toContain("Exclude SLA Remark");
    expect(sheet2Xml).toContain("QC ไม่ผ่าน");
    expect(sheet2Xml).toContain("อื่นๆ: รอทดสอบแล็บ");
  });
});
