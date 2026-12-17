import { describe, expect, it } from "vitest";
import {
  buildInitialFormValues,
  deserializeFormDraft,
  serializeFormDraft,
  validateAndBuildApiPayload,
} from "@/components/forms/job-form-helpers";
import { generateDemoJobs } from "@/lib/domain/demo-generator";
import {
  allocateDailyJobNo,
  computeNextJobNo,
  formatJobNo,
  isLegacyJobCode,
  isValidJobNo,
} from "@/lib/domain/job-number";
import { HOL_DEFAULT } from "@/lib/domain/working-days";
import { JobFormSchema } from "@/lib/validations/aw-schemas";

const HOL = new Set<string>(HOL_DEFAULT);

const VALID_JOB_PAYLOAD = {
  pi: "SUP-PI-2026/001",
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
  folder: "https://drive.example.com/JOB2612160001",
};

describe("Job No. domain rules (JOB + yymmdd + 4-digit running)", () => {
  it("formats JOB prefix + Gregorian ISO date and 4-digit zero-padded running number", () => {
    expect(formatJobNo("2026-12-16", 1)).toBe("JOB2612160001");
    expect(formatJobNo("2026-01-05", 42)).toBe("JOB2601050042");
    expect(formatJobNo("2025-11-30", 9999)).toBe("JOB2511309999");
  });

  it("allocates daily running numbers resetting at 0001 per date", () => {
    const counters = new Map<string, number>();
    expect(allocateDailyJobNo("2026-12-16", counters)).toBe("JOB2612160001");
    expect(allocateDailyJobNo("2026-12-16", counters)).toBe("JOB2612160002");
    expect(allocateDailyJobNo("2026-12-17", counters)).toBe("JOB2612170001");
    expect(allocateDailyJobNo("2026-12-16", counters)).toBe("JOB2612160003");
  });

  it("validates JOByymmddxxxx format, calendar dates, and non-zero running", () => {
    expect(isValidJobNo("JOB2612160001")).toBe(true);
    expect(isValidJobNo("JOB2402290001")).toBe(true); // 2024 leap year
    expect(isValidJobNo("JOB2602289999")).toBe(true);

    expect(isValidJobNo("PI2612160001")).toBe(false);
    expect(isValidJobNo("JOB-2612160001")).toBe(false);
    expect(isValidJobNo("job2612160001")).toBe(false);
    expect(isValidJobNo("JOB261216001")).toBe(false);
    expect(isValidJobNo("JOB26121600001")).toBe(false);
    expect(isValidJobNo("JOB2612160000")).toBe(false);
    expect(isValidJobNo("JOB2613010001")).toBe(false);
    expect(isValidJobNo("JOB2602290001")).toBe(false);
    expect(isValidJobNo("JOB2604310001")).toBe(false);
    expect(isValidJobNo("")).toBe(false);
  });

  it("identifies legacy J1001-style job codes", () => {
    expect(isLegacyJobCode("J1001")).toBe(true);
    expect(isLegacyJobCode("J12345")).toBe(true);
    expect(isLegacyJobCode("JOB2612160001")).toBe(false);
  });

  it("computes the next daily running Job No. from existing Job Nos.", () => {
    expect(computeNextJobNo("2026-12-16", [])).toBe("JOB2612160001");
    expect(
      computeNextJobNo("2026-12-16", ["JOB2612150009", "JOB2612160001", "JOB2612160003"])
    ).toBe("JOB2612160004");
    expect(
      computeNextJobNo("2026-12-17", ["JOB2612160001", "JOB2612160002"])
    ).toBe("JOB2612170001");
    expect(() => computeNextJobNo("2026-12-16", ["JOB2612169999"])).toThrow(RangeError);
  });

  it("requires manual supplier PI in JobFormSchema and trims whitespace", () => {
    const missingPi = JobFormSchema.safeParse({ ...VALID_JOB_PAYLOAD, pi: "   " });
    expect(missingPi.success).toBe(false);

    const tooLongPi = JobFormSchema.safeParse({ ...VALID_JOB_PAYLOAD, pi: "P".repeat(81) });
    expect(tooLongPi.success).toBe(false);

    const parsed = JobFormSchema.safeParse({ ...VALID_JOB_PAYLOAD, pi: "  SUP-PI-2026/001  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.pi).toBe("SUP-PI-2026/001");
      expect("jobNo" in parsed.data).toBe(false);
    }
  });

  it("validates UI form payload requiring manual PI and PI date and preserves PI in form drafts", () => {
    const emptyPiValues = {
      ...buildInitialFormValues("2026-12-16"),
      pi: "  ",
      piDate: "2026-12-16",
      sd1: "102",
      brief: "Y" as const,
      subDrafts: [{ label: "ร่างย่อย 1", url: "https://drive.example.com/folder", note: "" }],
    };
    const emptyChecked = validateAndBuildApiPayload(emptyPiValues);
    expect("err" in emptyChecked).toBe(true);

    const missingDateChecked = validateAndBuildApiPayload({
      ...emptyPiValues,
      pi: "INV-SUP-889",
      piDate: "",
    });
    expect("err" in missingDateChecked).toBe(true);

    const validValues = { ...emptyPiValues, pi: "  INV-SUP-889  " };
    const checked = validateAndBuildApiPayload(validValues);
    expect("data" in checked).toBe(true);
    if ("data" in checked && checked.data) {
      expect(checked.data.pi).toBe("INV-SUP-889");
    }

    const serialized = serializeFormDraft(validValues);
    expect(serialized.pi).toBe("  INV-SUP-889  ");
    const restored = deserializeFormDraft(serialized, buildInitialFormValues("2026-12-16"));
    expect(restored.pi).toBe("  INV-SUP-889  ");
  });

  it("generates all demo jobs with valid unique JOByymmddxxxx Job Nos. and supplier PI numbers", () => {
    const jobs = generateDemoJobs("2026-12-16", HOL);
    const seenJobNos = new Set<string>();
    const perDateRunnings = new Map<string, number[]>();

    for (const job of jobs) {
      expect(isValidJobNo(job.jobNo)).toBe(true);
      expect(seenJobNos.has(job.jobNo)).toBe(false);
      seenJobNos.add(job.jobNo);

      expect(job.pi.trim().length).toBeGreaterThan(0);
      expect(job.pi).not.toBe(job.jobNo);

      const expectedPrefix = `JOB${job.piDate.slice(2, 4)}${job.piDate.slice(5, 7)}${job.piDate.slice(8, 10)}`;
      expect(job.jobNo.slice(0, 9)).toBe(expectedPrefix);

      const running = Number(job.jobNo.slice(9));
      const list = perDateRunnings.get(job.piDate) ?? [];
      list.push(running);
      perDateRunnings.set(job.piDate, list);
    }

    for (const runnings of perDateRunnings.values()) {
      const sorted = [...runnings].sort((a, b) => a - b);
      expect(sorted).toEqual(Array.from({ length: sorted.length }, (_, idx) => idx + 1));
    }
  });
});
