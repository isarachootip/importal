import type { SubDraftEntry } from "./job-types";

export const HTTP_URL_REGEX = /^https?:\/\/\S+$/i;
export const MAX_FOLDER_LINKS = 20;

export function resolveFolderLinks(
  folder: string,
  folders?: readonly string[] | null
): string[] {
  const cleanedList = (folders ?? []).map((u) => u.trim()).filter(Boolean);
  if (cleanedList.length > 0) return cleanedList;
  const fallback = folder.trim();
  return fallback ? [fallback] : [];
}

export function parseUnknownSubDrafts(raw: unknown): SubDraftEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: SubDraftEntry[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const rec = item as Record<string, unknown>;
    const url = typeof rec.url === "string" ? rec.url.trim() : "";
    if (!url) return;
    const rawLabel = typeof rec.label === "string" ? rec.label.trim() : "";
    const note = typeof rec.note === "string" ? rec.note.trim() : "";
    out.push({
      label: rawLabel || `ร่างย่อย ${idx + 1}`,
      url,
      note,
    });
  });
  return out;
}

export function resolveSubDrafts(
  folder: string,
  folders?: readonly string[] | null,
  subDrafts?: readonly SubDraftEntry[] | null
): SubDraftEntry[] {
  const cleaned = (subDrafts ?? [])
    .map((item, idx) => ({
      label: item.label.trim() || `ร่างย่อย ${idx + 1}`,
      url: item.url.trim(),
      note: item.note.trim(),
    }))
    .filter((item) => item.url.length > 0);
  if (cleaned.length > 0) return cleaned;

  return resolveFolderLinks(folder, folders).map((url, idx) => ({
    label: `ร่างย่อย ${idx + 1}`,
    url,
    note: "",
  }));
}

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

export function validateSubDrafts(
  raw: readonly SubDraftEntry[]
): { subDrafts: SubDraftEntry[]; folders: string[] } | { err: string } {
  const nonEmpty: Array<{ idx: number; label: string; url: string; note: string }> = [];
  raw.forEach((row, idx) => {
    const label = row.label.trim();
    const url = row.url.trim();
    const note = row.note.trim();
    if (label || url || note) {
      nonEmpty.push({ idx, label, url, note });
    }
  });

  if (nonEmpty.length === 0) {
    return {
      err: "กรุณากรอก Link Share Folder อย่างน้อย 1 ร่างย่อย (ขึ้นต้นด้วย http:// หรือ https://)",
    };
  }
  if (nonEmpty.length > MAX_FOLDER_LINKS) {
    return { err: `สามารถเพิ่มร่างย่อยได้สูงสุด ${MAX_FOLDER_LINKS} รายการต่อ 1 งาน` };
  }

  const normalized: SubDraftEntry[] = [];
  for (let i = 0; i < nonEmpty.length; i++) {
    const item = nonEmpty[i]!;
    if (!item.url || !HTTP_URL_REGEX.test(item.url)) {
      return {
        err: `ร่างย่อยลำดับที่ ${item.idx + 1} ต้องมี Link Share Folder ที่ถูกต้อง (ขึ้นต้นด้วย http:// หรือ https://)`,
      };
    }
    normalized.push({
      label: item.label || `ร่างย่อย ${i + 1}`,
      url: item.url,
      note: item.note,
    });
  }

  const unique = new Set(normalized.map((x) => x.url));
  if (unique.size !== normalized.length) {
    return { err: "มี Link Share Folder ซ้ำกันระหว่างร่างย่อย กรุณาตรวจสอบอีกครั้ง" };
  }

  return {
    subDrafts: normalized,
    folders: normalized.map((x) => x.url),
  };
}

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

export function formatFolderLinksForText(folders: readonly string[]): string {
  return folders.map((u) => u.trim()).filter(Boolean).join("\n");
}

export function formatSubDraftsForText(subDrafts: readonly SubDraftEntry[]): string {
  return subDrafts
    .filter((item) => item.url.trim().length > 0)
    .map((item, idx) => {
      const label = item.label.trim() || `ร่างย่อย ${idx + 1}`;
      const note = item.note.trim();
      return note ? `${label}: ${item.url.trim()} (${note})` : `${label}: ${item.url.trim()}`;
    })
    .join("\n");
}
