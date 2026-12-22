import type { JobFileEntry, JobRecord } from "./job-types";
import { curSub } from "./sla-engine";
import { fmtThaiDate } from "./working-days";

export interface ReleaseSoInput {
  kind: "releaseSo";
  actorRole: string;
  today: string;
  soNumber?: string;
  soReleasedDate?: string;
  linkUrl?: string;
  uploadedFiles: JobFileEntry[];
  note: string;
}

export interface UpdateReleaseSoInput {
  kind: "updateReleaseSo";
  actorRole: string;
  today: string;
  soNumber?: string;
  soReleasedDate: string;
  note: string;
}

export function appendFilesOrLink(
  files: JobFileEntry[],
  linkUrl: string | undefined,
  uploadedFiles: JobFileEntry[],
  fallbackName: string | null,
  role: string,
  today: string
): JobFileEntry[] {
  const next = [...files];
  const trimmed = linkUrl?.trim() ?? "";
  if (trimmed) {
    if (!/^https?:\/\/\S+$/i.test(trimmed)) {
      throw new Error("Link ต้องขึ้นต้นด้วย http:// หรือ https://");
    }
    next.push({ name: trimmed, link: true, by: role, d: today });
    if (uploadedFiles.length === 0) return next;
  }
  if (uploadedFiles.length > 0) {
    uploadedFiles.forEach((f) => next.push(f));
  } else if (fallbackName) {
    next.push({ name: fallbackName, by: role, d: today });
  }
  return next;
}

export function applyReleaseSoTransition(job: JobRecord, input: ReleaseSoInput) {
  if (curSub(job) !== "In Production") {
    throw new Error("สามารถกด Release SO (ปล่อยตู้) ได้เฉพาะงานที่อยู่ในขั้น In Production เท่านั้น");
  }
  const soNumber = input.soNumber?.trim() || null;
  const releasedDate = input.soReleasedDate?.trim() || input.today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(releasedDate)) {
    throw new Error("รูปแบบวันที่ปล่อยตู้ไม่ถูกต้อง");
  }
  job.soNumber = soNumber;
  job.soReleasedDate = releasedDate;
  job.files = appendFilesOrLink(job.files, input.linkUrl, input.uploadedFiles, null, input.actorRole, input.today);

  const soTxt = soNumber ? ` · SO ${soNumber}` : "";
  const dateTxt = ` · วันที่ปล่อยตู้ ${fmtThaiDate(releasedDate)}`;
  job.history.push({
    sub: "Release SO",
    d: input.today,
    by: input.actorRole,
    act: `Release SO (ปล่อยตู้)${soTxt}${dateTxt}`,
    note: input.note,
    mark: "releaseSo",
  });

  return {
    job,
    nextSub: "Release SO" as const,
    notifyEventKey: "Release SO",
    toastMessage: `บันทึก Release SO (ปล่อยตู้) แล้ว${soTxt} · รอสินค้าเข้า (Goods Received)`,
  };
}

export function applyUpdateReleaseSo(
  job: JobRecord,
  input: UpdateReleaseSoInput
): { job: JobRecord; changes: string[]; toastMessage: string } {
  const sub = curSub(job);
  if (sub !== "Release SO" && sub !== "Goods Received") {
    throw new Error("สามารถแก้ไขข้อมูล Release SO ได้เฉพาะงานที่ปล่อยตู้แล้วเท่านั้น");
  }
  const nextSo = input.soNumber?.trim() || null;
  const nextDate = input.soReleasedDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
    throw new Error("รูปแบบวันที่ปล่อยตู้ไม่ถูกต้อง");
  }

  const changes: string[] = [];
  if ((job.soNumber ?? null) !== nextSo) {
    changes.push(`SO Number: ${job.soNumber ?? "–"} → ${nextSo ?? "–"}`);
  }
  if ((job.soReleasedDate ?? null) !== nextDate) {
    changes.push(
      `วันที่ปล่อยตู้ (Release SO): ${job.soReleasedDate ? fmtThaiDate(job.soReleasedDate) : "–"} → ${fmtThaiDate(nextDate)}`
    );
  }
  if (input.note.trim()) {
    changes.push(`หมายเหตุการแก้ SO: ${input.note.trim()}`);
  }

  job.soNumber = nextSo;
  job.soReleasedDate = nextDate;

  return {
    job,
    changes,
    toastMessage: changes.length > 0 ? "อัปเดตข้อมูล Release SO แล้ว" : "ไม่มีการเปลี่ยนแปลงข้อมูล Release SO",
  };
}
