import { describe, expect, it } from "vitest";
import { buildInitialFormValues, validateAndBuildApiPayload } from "@/components/forms/job-form-helpers";
import { generateDemoJobs } from "@/lib/domain/demo-generator";
import {
  allocateDailyPiNumber,
  computeNextPiNumber,
  formatPiNumber,
  isValidPiNumber,
} from "@/lib/domain/pi-number";
import { HOL_DEFAULT } from "@/lib/domain/working-days";
import { JobFormSchema } from "@/lib/validations/aw-schemas";

const HOL = new Set<string>(HOL_DEFAULT);

const VALID_JOB_PAYLOAD = {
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
  folder: "https://drive.example.com/PI2612160001",
};

describe("PI number domain rules (PI + yymmdd + 4-digit running)", () => {
  it("formats PI prefix + Gregorian ISO date and 4-digit zero-padded running number", () => {
    expect(formatPiNumber("2026-12-16", 1)).toBe("PI2612160001");
    expect(formatPiNumber("2026-01-05", 42)).toBe("PI2601050042");
    expect(formatPiNumber("2025-11-30", 9999)).toBe("PI2511309999");
  });

  it("allocates daily running numbers resetting at 0001 per date", () => {
    const counters = new Map<string, number>();
    expect(allocateDailyPiNumber("2026-12-16", counters)).toBe("PI2612160001");
    expect(allocateDailyPiNumber("2026-12-16", counters)).toBe("PI2612160002");
    expect(allocateDailyPiNumber("2026-12-17", counters)).toBe("PI2612170001");
    expect(allocateDailyPiNumber("2026-12-16", counters)).toBe("PI2612160003");
  });

  it("validates PIyymmddxxxx format, calendar dates, and non-zero running", () => {
    expect(isValidPiNumber("PI2612160001")).toBe(true);
    expect(isValidPiNumber("PI2402290001")).toBe(true); // 2024 leap year
    expect(isValidPiNumber("PI2602289999")).toBe(true);

    // Invalid formats
    expect(isValidPiNumber("2612160001")).toBe(false); // missing PI prefix
    expect(isValidPiNumber("PI-2612160001")).toBe(false); // unexpected hyphen
    expect(isValidPiNumber("PI-2611-040")).toBe(false);
    expect(isValidPiNumber("pi2612160001")).toBe(false); // lowercase prefix
    expect(isValidPiNumber("PI261216001")).toBe(false); // 9 digits
    expect(isValidPiNumber("PI26121600001")).toBe(false); // 11 digits
    expect(isValidPiNumber("PI2612160000")).toBe(false); // running 0000
    expect(isValidPiNumber("PI2613010001")).toBe(false); // month 13
    expect(isValidPiNumber("PI2602290001")).toBe(false); // 2026 non-leap year
    expect(isValidPiNumber("PI2604310001")).toBe(false); // April 31
    expect(isValidPiNumber("")).toBe(false);
  });

  it("computes the next daily running PI number from existing PI numbers", () => {
    expect(computeNextPiNumber("2026-12-16", [])).toBe("PI2612160001");
    expect(
      computeNextPiNumber("2026-12-16", ["PI2612150009", "PI2612160001", "PI2612160003"])
    ).toBe("PI2612160004");
    expect(
      computeNextPiNumber("2026-12-17", ["PI2612160001", "PI2612160002"])
    ).toBe("PI2612170001");
    expect(() => computeNextPiNumber("2026-12-16", ["PI2612169999"])).toThrow(RangeError);
  });

  it("accepts job form payloads without manual pi and strips client-supplied pi", () => {
    const parsedWithoutPi = JobFormSchema.safeParse(VALID_JOB_PAYLOAD);
    expect(parsedWithoutPi.success).toBe(true);
    if (parsedWithoutPi.success) {
      expect("pi" in parsedWithoutPi.data).toBe(false);
    }

    const parsedWithExtraPi = JobFormSchema.safeParse({
      ...VALID_JOB_PAYLOAD,
      pi: "PI2612169999",
    });
    expect(parsedWithExtraPi.success).toBe(true);
    if (parsedWithExtraPi.success) {
      expect("pi" in parsedWithExtraPi.data).toBe(false);
    }
  });

  it("validates UI form payload without requiring manual PI input", () => {
    const values = {
      ...buildInitialFormValues("2026-12-16"),
      pi: "",
      sd1: "102",
      brief: "Y" as const,
      folders: ["https://drive.example.com/folder"],
    };
    const checked = validateAndBuildApiPayload(values);
    expect("data" in checked).toBe(true);
    if ("data" in checked && checked.data) {
      expect("pi" in checked.data).toBe(false);
    }
  });

  it("generates all demo jobs with valid unique PIyymmddxxxx PI numbers resetting daily", () => {
    const jobs = generateDemoJobs("2026-12-16", HOL);
    const seen = new Set<string>();
    const perDateRunnings = new Map<string, number[]>();

    for (const job of jobs) {
      expect(isValidPiNumber(job.pi)).toBe(true);
      expect(seen.has(job.pi)).toBe(false);
      seen.add(job.pi);

      const expectedPrefix = `PI${job.piDate.slice(2, 4)}${job.piDate.slice(5, 7)}${job.piDate.slice(8, 10)}`;
      expect(job.pi.slice(0, 8)).toBe(expectedPrefix);

      const running = Number(job.pi.slice(8));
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
