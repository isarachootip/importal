import type { FormDraft, Prisma } from "@prisma/client";
import type { TrackerSession } from "@/lib/auth/types";
import { prisma } from "@/lib/db/prisma";
import {
  canAccessCreateDraft,
  isCreateDraftAuthorizedRole,
  isCreateDraftKey,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";
import { timeBangkokHm, todayBangkok } from "@/lib/domain/working-days";
import { ApiError } from "./api-helpers";

export function mapDbDraftToData(d: FormDraft): DraftData {
  return {
    key: d.draftKey,
    ownerEmail: d.ownerEmail,
    v: (d.values as Record<string, string | boolean>) ?? {},
    files: d.fileNames,
    d: d.savedDate,
    t: d.savedTime,
    by: d.savedBy,
    updatedAt: d.updatedAt.toISOString(),
  };
}

export async function listDraftsForSession(
  session: TrackerSession
): Promise<Record<string, DraftData>> {
  const rows = await prisma.formDraft.findMany({
    orderBy: { updatedAt: "desc" },
  });
  const drafts: Record<string, DraftData> = {};
  for (const row of rows) {
    const mapped = mapDbDraftToData(row);
    if (!canAccessCreateDraft(mapped, session)) continue;
    drafts[mapped.key] = mapped;
  }
  return drafts;
}

export async function saveFormDraftForSession(
  key: string,
  values: Record<string, string | boolean>,
  fileNames: string[],
  session: TrackerSession
): Promise<DraftData> {
  const isCreate = isCreateDraftKey(key);
  if (isCreate && !isCreateDraftAuthorizedRole(session.role)) {
    throw new ApiError(403, "การบันทึกร่างแจ้งงานใหม่ทำได้โดย Import, ผู้บริหาร หรือ Admin เท่านั้น");
  }

  const existing = await prisma.formDraft.findUnique({ where: { draftKey: key } });
  if (existing && isCreate) {
    const allowed = canAccessCreateDraft(mapDbDraftToData(existing), session);
    if (!allowed) {
      throw new ApiError(403, "ไม่มีสิทธิ์แก้ไขแบบร่างของผู้ใช้อื่น");
    }
  }

  const savedDate = todayBangkok();
  const savedTime = timeBangkokHm();
  const resolvedOwnerEmail = isCreate
    ? existing?.ownerEmail ?? session.userEmail
    : existing?.ownerEmail ?? null;

  const saved = await prisma.formDraft.upsert({
    where: { draftKey: key },
    update: {
      ownerEmail: resolvedOwnerEmail,
      values,
      fileNames,
      savedDate,
      savedTime,
      savedBy: session.userDisplayName,
    },
    create: {
      draftKey: key,
      ownerEmail: resolvedOwnerEmail,
      values,
      fileNames,
      savedDate,
      savedTime,
      savedBy: session.userDisplayName,
    },
  });

  return mapDbDraftToData(saved);
}

export async function deleteFormDraftForSession(
  key: string,
  session: TrackerSession
): Promise<void> {
  const existing = await prisma.formDraft.findUnique({ where: { draftKey: key } });
  if (!existing) return;

  if (isCreateDraftKey(key)) {
    const allowed = canAccessCreateDraft(mapDbDraftToData(existing), session);
    if (!allowed) {
      throw new ApiError(403, "ไม่มีสิทธิ์ลบแบบร่างของผู้ใช้อื่น");
    }
  }

  await prisma.formDraft.deleteMany({ where: { draftKey: key } });
}

export async function deleteSubmittedCreateDraft(
  tx: Prisma.TransactionClient,
  draftKey: string | undefined,
  session: TrackerSession
): Promise<void> {
  if (!draftKey || !isCreateDraftKey(draftKey)) return;
  const existing = await tx.formDraft.findUnique({ where: { draftKey } });
  if (!existing) return;
  if (!canAccessCreateDraft(mapDbDraftToData(existing), session)) {
    throw new ApiError(403, "ไม่มีสิทธิ์ส่งงานจากแบบร่างของผู้ใช้อื่น");
  }
  await tx.formDraft.deleteMany({ where: { draftKey } });
}
