import { describe, expect, it } from "vitest";
import { PATTERNS, SUB_MAP, type SubStatus } from "@/lib/domain/aw-constants";
import { generateDemoJobs } from "@/lib/domain/demo-generator";
import { HOL_DEFAULT } from "@/lib/domain/working-days";

const HOL = new Set<string>(HOL_DEFAULT);
const ALL_SUB_STATUSES = Object.keys(SUB_MAP) as SubStatus[];

describe("generateDemoJobs (1 sample job per Sub-Status)", () => {
  const today = "2026-12-17";
  const jobs = generateDemoJobs(today, HOL);

  it("generates exactly one sample job for every Sub-Status in SUB_MAP", () => {
    expect(jobs).toHaveLength(ALL_SUB_STATUSES.length);

    const counts = new Map<SubStatus, number>();
    for (const job of jobs) {
      const currentSub = job.history.at(-1)?.sub;
      expect(currentSub).toBeDefined();
      counts.set(currentSub!, (counts.get(currentSub!) ?? 0) + 1);
    }

    for (const sub of ALL_SUB_STATUSES) {
      expect(counts.get(sub), `Expected exactly 1 job for sub-status "${sub}"`).toBe(1);
    }
  });

  it("produces chronological history dates <= today and covers all patterns and license types", () => {
    const patterns = new Set(jobs.map((j) => j.pattern));
    const licenses = new Set(jobs.map((j) => j.license));

    for (const p of PATTERNS) {
      expect(patterns.has(p.id)).toBe(true);
    }
    expect(licenses.has("ไม่มี")).toBe(true);
    expect(licenses.has("TISI (มอก.)")).toBe(true);
    expect(licenses.has("อย.")).toBe(true);

    for (const job of jobs) {
      expect(job.history.length).toBeGreaterThan(0);
      expect(job.piDate <= job.history[0]!.d).toBe(true);
      for (let i = 0; i < job.history.length; i++) {
        expect(job.history[i]!.d <= today).toBe(true);
        if (i > 0) {
          expect(job.history[i - 1]!.d <= job.history[i]!.d).toBe(true);
        }
      }
    }
  });

  it("attaches realistic production artifacts (leadtime, files, SKUs, SO) for production, release SO, and received jobs", () => {
    const inProd = jobs.find((j) => j.history.at(-1)?.sub === "In Production");
    const releaseSo = jobs.find((j) => j.history.at(-1)?.sub === "Release SO");
    const received = jobs.find((j) => j.history.at(-1)?.sub === "Goods Received");

    expect(inProd?.leadtime).toBeGreaterThan(0);
    expect(inProd?.skuFile).toBeTruthy();
    expect(inProd?.skus.length).toBeGreaterThan(0);
    expect(inProd?.files.length).toBeGreaterThanOrEqual(2);

    expect(releaseSo?.leadtime).toBeGreaterThan(0);
    expect(releaseSo?.soNumber).toBeTruthy();
    expect(releaseSo?.soReleasedDate).toBeTruthy();
    expect(releaseSo?.skus.length).toBeGreaterThan(0);

    expect(received?.leadtime).toBeGreaterThan(0);
    expect(received?.poNumber).toBeTruthy();
    expect(received?.soNumber).toBeTruthy();
    expect(received?.skus.some((s) => Boolean(s.gr))).toBe(true);
  });
});
