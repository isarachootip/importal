import type { JobRecord, OutboxMail } from "@/lib/domain/job-types";

export interface PendingDraftConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => void;
}

export function buildCreateNewConfirm(onConfirm: () => void): PendingDraftConfirm {
  return {
    title: "มีการแก้ไขที่ยังไม่ได้บันทึก",
    message:
      "หากสร้างงานใหม่ ข้อมูลที่แก้ไขค้างไว้ในฟอร์มปัจจุบันจะหายไป ต้องการสร้างงานใหม่พร้อมออกเลข Job No. ใหม่หรือไม่?",
    confirmLabel: "สร้างงานใหม่",
    danger: true,
    run: onConfirm,
  };
}

export function buildSwitchDraftConfirm(onConfirm: () => void): PendingDraftConfirm {
  return {
    title: "มีการแก้ไขที่ยังไม่ได้บันทึก",
    message:
      "หากสลับไปเปิดแบบร่างอื่น ข้อมูลที่แก้ไขค้างไว้ในฟอร์มปัจจุบันจะหายไป ต้องการดำเนินการต่อหรือไม่?",
    confirmLabel: "สลับร่าง",
    danger: true,
    run: onConfirm,
  };
}

export function buildDuplicatePiConfirm(
  pi: string,
  dupJobs: readonly JobRecord[],
  onConfirm: () => void
): PendingDraftConfirm {
  const refList = dupJobs.slice(0, 3).map((j) => j.jobNo).join(", ");
  const extra = dupJobs.length > 3 ? ` และอีก ${dupJobs.length - 3} งาน` : "";
  return {
    title: "พบเลขที่ PI ซ้ำกับงานที่มีอยู่แล้ว",
    message: `เลขที่ PI "${pi}" ถูกใช้แล้วในงาน ${refList}${extra} · ต้องการยืนยันส่งงานใหม่ภายใต้เลขที่ PI นี้หรือไม่?`,
    confirmLabel: "ยืนยันส่งงานด้วย PI นี้",
    danger: false,
    run: onConfirm,
  };
}

export async function submitCreateJobRequest(
  payload: Record<string, unknown>,
  activeDraftKey: string | null
): Promise<{ job: JobRecord; mail?: OutboxMail | null }> {
  const res = await fetch("/api/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      ...(activeDraftKey ? { draftKey: activeDraftKey } : {}),
    }),
  });
  const json = (await res.json()) as {
    job?: JobRecord;
    mail?: OutboxMail | null;
    error?: string;
  };
  if (!res.ok || !json.job) throw new Error(json.error ?? "แจ้งงานไม่สำเร็จ");
  return { job: json.job, mail: json.mail };
}
