export const HTTP_URL_REGEX = /^https?:\/\/\S+$/i;
export const MAX_FOLDER_LINKS = 20;

/**
 * Resolves the canonical ordered list of Share Folder links for a job,
 * gracefully falling back to the legacy single `folder` string.
 */
export function resolveFolderLinks(
  folder: string,
  folders?: readonly string[] | null
): string[] {
  const cleanedList = (folders ?? []).map((u) => u.trim()).filter(Boolean);
  if (cleanedList.length > 0) return cleanedList;
  const fallback = folder.trim();
  return fallback ? [fallback] : [];
}

/**
 * Validates and normalizes an array of user-entered Share Folder links.
 * Blank extra rows are ignored as long as at least one valid URL exists.
 */
export function validateFolderLinks(
  rawLinks: readonly string[]
): { folders: string[] } | { err: string } {
  const nonEmpty: Array<{ idx: number; url: string }> = [];
  rawLinks.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (trimmed) nonEmpty.push({ idx, url: trimmed });
  });

  if (nonEmpty.length === 0) {
    return {
      err: "กรุณากรอก Link Share Folder อย่างน้อย 1 ลิงก์ (ขึ้นต้นด้วย http:// หรือ https://)",
    };
  }
  if (nonEmpty.length > MAX_FOLDER_LINKS) {
    return { err: `สามารถเพิ่ม Link Share Folder ได้สูงสุด ${MAX_FOLDER_LINKS} ลิงก์ต่อ 1 PI` };
  }

  for (const item of nonEmpty) {
    if (!HTTP_URL_REGEX.test(item.url)) {
      return {
        err: `Link Share Folder ลำดับที่ ${item.idx + 1} ไม่ถูกต้อง (ต้องขึ้นต้นด้วย http:// หรือ https://)`,
      };
    }
  }

  const unique = new Set(nonEmpty.map((x) => x.url));
  if (unique.size !== nonEmpty.length) {
    return { err: "มี Link Share Folder ซ้ำกัน กรุณาตรวจสอบอีกครั้ง" };
  }

  return { folders: nonEmpty.map((x) => x.url) };
}

/**
 * Returns a trimmed, safe http(s) URL suitable for use in an <a href> tag,
 * or null if the input is empty or not a valid http/https URL.
 */
export function toOpenableHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || !HTTP_URL_REGEX.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

/**
 * Formats one or more Share Folder links into a clean plain-text value
 * for Excel exports and edit logs.
 */
export function formatFolderLinksForText(folders: readonly string[]): string {
  return folders.map((u) => u.trim()).filter(Boolean).join("\n");
}
