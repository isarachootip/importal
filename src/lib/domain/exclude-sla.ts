import type { SubStatus } from "./aw-constants";
import type { JobRecord } from "./job-types";
import { curSub } from "./sla-engine";

export const EXCLUDE_SLA_OTHER = "อื่นๆ" as const;
export const PRODUCTION_SLA_STANDARD_DAYS = 55;

export const EXCLUDE_SLA_REMARKS = [
  "มอก.ไม่ผ่าน",
  "QC ไม่ผ่าน",
  "สินค้าพิเศษ Leadtime เกิน 55 วัน",
  "สินค้า Seasonal",
  EXCLUDE_SLA_OTHER,
] as const;

export type ExcludeSlaRemark = (typeof EXCLUDE_SLA_REMARKS)[number];

export const EXCLUDE_SLA_EDITABLE_SUBS: readonly SubStatus[] = [
  "In Production",
  "Release SO",
  "Goods Received",
];

export interface ExcludeSlaSummaryRow {
  remark: ExcludeSlaRemark;
  count: number;
  isExcluded: boolean;
}

export interface ExcludeSlaSummaryData {
  totalJobs: number;
  totalTagged: number;
  totalExcluded: number;
  rows: ExcludeSlaSummaryRow[];
}

export interface UpdateExcludeSlaInput {
  excludeSlaRemark: string | null | undefined;
  excludeSlaNote?: string | null;
}

export interface UpdateExcludeSlaResult {
  job: JobRecord;
  changes: string[];
  toastMessage: string;
}

export function isExcludeSlaRemark(value: string): value is ExcludeSlaRemark {
  return (EXCLUDE_SLA_REMARKS as readonly string[]).includes(value);
}

export function isExcludeSlaEditableSub(sub: SubStatus): boolean {
  return EXCLUDE_SLA_EDITABLE_SUBS.includes(sub);
}

export function normalizeExcludeSla(
  remark: string | null | undefined,
  note?: string | null
): { remark: ExcludeSlaRemark | null; note: string | null } {
  const trimmedRemark = (remark ?? "").trim();
  if (!trimmedRemark) return { remark: null, note: null };
  if (!isExcludeSlaRemark(trimmedRemark)) {
    throw new Error("เหตุผล Exclude SLA Remark ไม่ถูกต้อง");
  }
  const trimmedNote = (note ?? "").trim();
  if (trimmedRemark === EXCLUDE_SLA_OTHER) {
    if (!trimmedNote) {
      throw new Error("กรุณาระบุรายละเอียดเพิ่มเติมเมื่อเลือกเหตุผล อื่นๆ");
    }
    return { remark: trimmedRemark, note: trimmedNote };
  }
  return { remark: trimmedRemark, note: null };
}

export function formatExcludeSlaRemark(
  remark?: string | null,
  note?: string | null
): string {
  const r = (remark ?? "").trim();
  if (!r) return "";
  if (r === EXCLUDE_SLA_OTHER) {
    const n = (note ?? "").trim();
    return n ? `${r}: ${n}` : r;
  }
  return r;
}

export function filterJobsByExcludeSla(
  jobs: JobRecord[],
  excludedRemarks: readonly string[]
): JobRecord[] {
  if (!excludedRemarks.length) return jobs;
  const excludedSet = new Set(excludedRemarks);
  return jobs.filter((j) => {
    const remark = (j.excludeSlaRemark ?? "").trim();
    return !remark || !excludedSet.has(remark);
  });
}

export function computeExcludeSlaSummary(
  baseJobs: JobRecord[],
  excludedRemarks: readonly string[]
): ExcludeSlaSummaryData {
  const excludedSet = new Set(excludedRemarks);
  const counts = new Map<ExcludeSlaRemark, number>();
  for (const r of EXCLUDE_SLA_REMARKS) counts.set(r, 0);

  let totalTagged = 0;
  let totalExcluded = 0;

  for (const job of baseJobs) {
    const remark = (job.excludeSlaRemark ?? "").trim();
    if (!remark || !isExcludeSlaRemark(remark)) continue;
    counts.set(remark, (counts.get(remark) ?? 0) + 1);
    totalTagged += 1;
    if (excludedSet.has(remark)) totalExcluded += 1;
  }

  return {
    totalJobs: baseJobs.length,
    totalTagged,
    totalExcluded,
    rows: EXCLUDE_SLA_REMARKS.map((remark) => ({
      remark,
      count: counts.get(remark) ?? 0,
      isExcluded: excludedSet.has(remark),
    })),
  };
}

export function applyUpdateExcludeSla(
  source: JobRecord,
  input: UpdateExcludeSlaInput
): UpdateExcludeSlaResult {
  const sub = curSub(source);
  if (!isExcludeSlaEditableSub(sub)) {
    throw new Error("ระบุหรือแก้ไข Exclude SLA Remark ได้เฉพาะสถานะ In Production, Release SO หรือ Goods Received");
  }

  const normalized = normalizeExcludeSla(input.excludeSlaRemark, input.excludeSlaNote);
  const prevFormatted = formatExcludeSlaRemark(source.excludeSlaRemark, source.excludeSlaNote);
  const nextFormatted = formatExcludeSlaRemark(normalized.remark, normalized.note);

  const job: JobRecord = {
    ...source,
    excludeSlaRemark: normalized.remark,
    excludeSlaNote: normalized.note,
  };

  if (prevFormatted === nextFormatted) {
    return {
      job,
      changes: [],
      toastMessage: "ไม่มีการเปลี่ยนแปลง Exclude SLA Remark",
    };
  }

  const changeLine = `Exclude SLA Remark: ${prevFormatted || "ไม่มี"} → ${nextFormatted || "ไม่มี"}`;
  return {
    job,
    changes: [changeLine],
    toastMessage: nextFormatted
      ? `บันทึก Exclude SLA Remark (${nextFormatted}) แล้ว`
      : "ล้างค่า Exclude SLA Remark แล้ว",
  };
}
