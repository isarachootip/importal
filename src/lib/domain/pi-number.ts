const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
export const PI_PREFIX = "PI";
export const PI_NUMBER_REGEX = /^PI\d{10}$/;
export const BARE_PI_NUMBER_REGEX = /^\d{10}$/;
export const LEGACY_DEMO_PI_REGEX = /^PI-\d{4}-\d{3}$/;

export const PI_NUMBER_ERROR_MSG =
  "รูปแบบ PI Number ต้องขึ้นต้นด้วย PI ตามด้วยตัวเลข 10 หลัก yymmdd + running 4 หลัก (เช่น PI2612160001)";

/**
 * Extracts Gregorian `yymmdd` prefix from an ISO date string (`YYYY-MM-DD`).
 */
export function formatPiDatePrefix(isoDate: string): string {
  const match = ISO_DATE_REGEX.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date for PI prefix: "${isoDate}"`);
  }
  const [, yyyy, mm, dd] = match;
  return `${yyyy!.slice(2, 4)}${mm}${dd}`;
}

/**
 * Formats a PI number as `PIyymmddxxxx` (`PI` + Gregorian date + 4-digit running 0001-9999).
 */
export function formatPiNumber(isoDate: string, running: number): string {
  if (!Number.isInteger(running) || running < 1 || running > 9999) {
    throw new RangeError(`PI running number must be an integer between 1 and 9999, got ${running}`);
  }
  return `${PI_PREFIX}${formatPiDatePrefix(isoDate)}${String(running).padStart(4, "0")}`;
}

/**
 * Allocates the next daily running PI number (`PIyymmdd0001`, `PIyymmdd0002`, ...) for `isoDate`.
 */
export function allocateDailyPiNumber(isoDate: string, counters: Map<string, number>): string {
  const prefix = formatPiDatePrefix(isoDate);
  const nextRunning = (counters.get(prefix) ?? 0) + 1;
  counters.set(prefix, nextRunning);
  return `${PI_PREFIX}${prefix}${String(nextRunning).padStart(4, "0")}`;
}

/**
 * Computes the next sequential daily PI number (`PIyymmddxxxx`) for `isoDate`
 * based on existing PI numbers, starting from `0001`.
 */
export function computeNextPiNumber(isoDate: string, existingPiNumbers: Iterable<string>): string {
  const fullPrefix = `${PI_PREFIX}${formatPiDatePrefix(isoDate)}`;
  let maxRunning = 0;
  for (const raw of existingPiNumbers) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith(fullPrefix) || trimmed.length !== fullPrefix.length + 4) continue;
    const suffix = trimmed.slice(fullPrefix.length);
    if (!/^\d{4}$/.test(suffix)) continue;
    const running = Number(suffix);
    if (running > maxRunning) maxRunning = running;
  }
  return formatPiNumber(isoDate, maxRunning + 1);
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
 * Validates `PIyymmddxxxx`:
 * - starts with uppercase `PI` followed by 10 digits
 * - valid Gregorian calendar date (`20yy-mm-dd`)
 * - running number between `0001` and `9999`
 */
export function isValidPiNumber(value: string): boolean {
  const trimmed = value.trim();
  if (!PI_NUMBER_REGEX.test(trimmed)) return false;
  return hasValidDateAndRunning(trimmed.slice(PI_PREFIX.length));
}

export function isBareNumericPiNumber(value: string): boolean {
  const trimmed = value.trim();
  if (!BARE_PI_NUMBER_REGEX.test(trimmed)) return false;
  return hasValidDateAndRunning(trimmed);
}

export function isLegacyDemoPiNumber(value: string): boolean {
  return LEGACY_DEMO_PI_REGEX.test(value.trim());
}
