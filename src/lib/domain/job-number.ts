const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
export const JOB_NO_PREFIX = "JOB";
export const JOB_NO_REGEX = /^JOB\d{10}$/;
export const LEGACY_JOB_CODE_REGEX = /^J\d+$/;
export const PI_NUMBER_MAX_LENGTH = 80;

export const JOB_NO_ERROR_MSG =
  "รูปแบบ Job No. ต้องขึ้นต้นด้วย JOB ตามด้วยตัวเลข 10 หลัก yymmdd + running 4 หลัก (เช่น JOB2612160001)";

/**
 * Extracts Gregorian `yymmdd` prefix from an ISO date string (`YYYY-MM-DD`).
 */
export function formatJobNoDatePrefix(isoDate: string): string {
  const match = ISO_DATE_REGEX.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date for Job No. prefix: "${isoDate}"`);
  }
  const [, yyyy, mm, dd] = match;
  return `${yyyy!.slice(2, 4)}${mm}${dd}`;
}

/**
 * Formats a Job No. as `JOByymmddxxxx` (`JOB` + Gregorian date + 4-digit running 0001-9999).
 */
export function formatJobNo(isoDate: string, running: number): string {
  if (!Number.isInteger(running) || running < 1 || running > 9999) {
    throw new RangeError(`Job No. running number must be an integer between 1 and 9999, got ${running}`);
  }
  return `${JOB_NO_PREFIX}${formatJobNoDatePrefix(isoDate)}${String(running).padStart(4, "0")}`;
}

/**
 * Allocates the next daily running Job No. (`JOByymmdd0001`, `JOByymmdd0002`, ...) for `isoDate`.
 */
export function allocateDailyJobNo(isoDate: string, counters: Map<string, number>): string {
  const prefix = formatJobNoDatePrefix(isoDate);
  const nextRunning = (counters.get(prefix) ?? 0) + 1;
  counters.set(prefix, nextRunning);
  return `${JOB_NO_PREFIX}${prefix}${String(nextRunning).padStart(4, "0")}`;
}

/**
 * Computes the next sequential daily Job No. (`JOByymmddxxxx`) for `isoDate`
 * based on existing Job Nos., starting from `0001`.
 */
export function computeNextJobNo(isoDate: string, existingJobNos: Iterable<string>): string {
  const fullPrefix = `${JOB_NO_PREFIX}${formatJobNoDatePrefix(isoDate)}`;
  let maxRunning = 0;
  for (const raw of existingJobNos) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith(fullPrefix) || trimmed.length !== fullPrefix.length + 4) continue;
    const suffix = trimmed.slice(fullPrefix.length);
    if (!/^\d{4}$/.test(suffix)) continue;
    const running = Number(suffix);
    if (running > maxRunning) maxRunning = running;
  }
  return formatJobNo(isoDate, maxRunning + 1);
}

function hasValidDateAndRunning(digits: string): boolean {
  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  const running = Number(digits.slice(6, 10));

  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || running < 1) return false;

  const fullYear = 2000 + yy;
  const check = new Date(Date.UTC(fullYear, mm - 1, dd));
  return (
    check.getUTCFullYear() === fullYear &&
    check.getUTCMonth() === mm - 1 &&
    check.getUTCDate() === dd
  );
}

/**
 * Validates `JOByymmddxxxx`:
 * - starts with uppercase `JOB` followed by 10 digits
 * - valid Gregorian calendar date (`20yy-mm-dd`)
 * - running number between `0001` and `9999`
 */
export function isValidJobNo(value: string): boolean {
  const trimmed = value.trim();
  if (!JOB_NO_REGEX.test(trimmed)) return false;
  return hasValidDateAndRunning(trimmed.slice(JOB_NO_PREFIX.length));
}

export function isLegacyJobCode(value: string): boolean {
  return LEGACY_JOB_CODE_REGEX.test(value.trim());
}

/**
 * Formats a concise human-readable reference combining Job No. and Supplier PI.
 */
export function formatJobRef(jobNo: string, pi: string): string {
  const cleanJob = jobNo.trim();
  const cleanPi = pi.trim();
  if (!cleanJob) return cleanPi;
  if (!cleanPi || cleanPi === cleanJob) return cleanJob;
  return `${cleanJob} (PI: ${cleanPi})`;
}
