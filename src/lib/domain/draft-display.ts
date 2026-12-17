import { summarizeCreateDraft } from "./create-drafts";
import type { DraftData } from "./job-types";
import { fmtThaiDate } from "./working-days";

export function formatDraftChipLabel(draft: DraftData): string {
  return summarizeCreateDraft(draft).title;
}

export function formatDraftChipTooltip(draft: DraftData, isForeignOwner: boolean): string {
  const summary = summarizeCreateDraft(draft);

  const headerParts: string[] = [summary.title];
  if (summary.hasPi && summary.jobNo) {
    headerParts.push(`PI: ${summary.pi}`);
  }
  if (summary.subDrafts.length > 0) {
    headerParts.push(`${summary.subDrafts.length} ร่างย่อย`);
  }

  const metaParts: string[] = [`บันทึกไว้ ${fmtThaiDate(draft.d)} ${draft.t} น.`, `ล่าสุดโดย ${draft.by}`];
  if (isForeignOwner) {
    metaParts.push(`เจ้าของร่าง: ${summary.ownerLabel}`);
  }

  return [
    headerParts.join(" · "),
    summary.subtitle,
    metaParts.join(" · "),
    "คลิกเพื่อเปิดแก้ไข / ยืนยัน PI",
  ].join("\n");
}
