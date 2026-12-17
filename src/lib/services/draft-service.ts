import { Prisma } from "@prisma/client";
import type { TrackerSession } from "@/lib/auth/types";
import { prisma } from "@/lib/db/prisma";
import {
  canAccessCreateDraft,
  type DraftAccessStaffEntry,
  isCreateDraftAuthorizedRole,
  isCreateDraftKey,
} from "@/lib/domain/create-drafts";
import { diffCreateDraftValues, parseDraftEditLogs } from "@/lib/domain/draft-diff";
import type { DraftData, DraftEditLogEntry } from "@/lib/domain/job-types";
import { timeBangkokHm, todayBangkok } from "@/lib/domain/working-days";
import { ApiError } from "./api-helpers";
import {
  allocateCombinedNextJobNo,
  fetchDraftAccessStaff,
  mapDbDraftToData,
} from "./draft-helpers";

export { allocateCombinedNextJobNo, fetchDraftAccessStaff, mapDbDraftToData } from "./draft-helpers";

export interface ConsumedCreateDraft {
  jobNo: string | null;
  ownerEmail: string | null;
  ownerName: string | null;
  editLogs: DraftEditLogEntry[];
}

export async function listDraftsForSession(
  session: TrackerSession
): Promise<Record<string, DraftData>> {
  const [rows, staffList] = await Promise.all([
    prisma.formDraft.findMany({ orderBy: { updatedAt: "desc" } }),
    fetchDraftAccessStaff(),
  ]);
  const drafts: Record<string, DraftData> = {};
  for (const row of rows) {
    const mapped = mapDbDraftToData(row);
    if (!canAccessCreateDraft(mapped, session, staffList)) continue;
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

  const [existing, staffList] = await Promise.all([
    prisma.formDraft.findUnique({ where: { draftKey: key } }),
    isCreate ? fetchDraftAccessStaff() : Promise.resolve([]),
  ]);

  if (existing && isCreate && !canAccessCreateDraft(mapDbDraftToData(existing), session, staffList)) {
    throw new ApiError(403, "ไม่มีสิทธิ์แก้ไขแบบร่างของผู้ใช้อื่น");
  }

  const savedDate = todayBangkok();
  const savedTime = timeBangkokHm();
  const resolvedOwnerEmail = isCreate ? existing?.ownerEmail ?? session.userEmail : existing?.ownerEmail ?? null;
  const resolvedOwnerName = isCreate
    ? existing?.ownerName ?? existing?.savedBy ?? session.userDisplayName
    : existing?.ownerName ?? null;

  const prevLogs = existing ? parseDraftEditLogs(existing.editLogs) : [];
  let nextLogs: DraftEditLogEntry[] = prevLogs;
  if (isCreate && existing) {
    const prevValues = (existing.values as Record<string, string | boolean>) ?? {};
    const changes = diffCreateDraftValues(prevValues, values);
    if (changes.length > 0) {
      nextLogs = [
        ...prevLogs,
        {
          d: savedDate,
          t: savedTime,
          by: session.role,
          user: session.userDisplayName,
          email: session.userEmail,
          ch: changes,
        },
      ];
    }
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const saved = await prisma.$transaction(async (tx) => {
        const resolvedJobNo = isCreate
          ? existing?.jobNo ?? (await allocateCombinedNextJobNo(tx, savedDate))
          : existing?.jobNo ?? null;

        const logsToStore: DraftEditLogEntry[] =
          isCreate && !existing
            ? [
                {
                  d: savedDate,
                  t: savedTime,
                  by: session.role,
                  user: session.userDisplayName,
                  email: session.userEmail,
                  ch: [`สร้างฉบับร่าง (${resolvedJobNo})`],
                },
              ]
            : nextLogs;

        const payload = {
          jobNo: resolvedJobNo,
          ownerEmail: resolvedOwnerEmail,
          ownerName: resolvedOwnerName,
          values,
          fileNames,
          editLogs: logsToStore as unknown as Prisma.InputJsonValue,
          savedDate,
          savedTime,
          savedBy: session.userDisplayName,
        };

        return tx.formDraft.upsert({
          where: { draftKey: key },
          update: payload,
          create: { draftKey: key, ...payload },
        });
      });
      return mapDbDraftToData(saved);
    } catch (err) {
      const isUniqueClash =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!isUniqueClash || attempt === 4) throw err;
    }
  }

  throw new ApiError(500, "ไม่สามารถจองเลขที่ Job No. สำหรับฉบับร่างได้ กรุณาลองใหม่");
}

export async function deleteFormDraftForSession(
  key: string,
  session: TrackerSession
): Promise<void> {
  const existing = await prisma.formDraft.findUnique({ where: { draftKey: key } });
  if (!existing) return;

  if (isCreateDraftKey(key)) {
    const staffList = await fetchDraftAccessStaff();
    if (!canAccessCreateDraft(mapDbDraftToData(existing), session, staffList)) {
      throw new ApiError(403, "ไม่มีสิทธิ์ลบแบบร่างของผู้ใช้อื่น");
    }
  }

  await prisma.formDraft.deleteMany({ where: { draftKey: key } });
}

export async function consumeSubmittedCreateDraft(
  tx: Prisma.TransactionClient,
  draftKey: string | undefined,
  session: TrackerSession,
  staffList: readonly DraftAccessStaffEntry[]
): Promise<ConsumedCreateDraft | null> {
  if (!draftKey || !isCreateDraftKey(draftKey)) return null;
  const existing = await tx.formDraft.findUnique({ where: { draftKey } });
  if (!existing) return null;
  const mapped = mapDbDraftToData(existing);
  if (!canAccessCreateDraft(mapped, session, staffList)) {
    throw new ApiError(403, "ไม่มีสิทธิ์ส่งงานจากแบบร่างของผู้ใช้อื่น");
  }
  await tx.formDraft.deleteMany({ where: { draftKey } });
  return {
    jobNo: existing.jobNo ?? null,
    ownerEmail: existing.ownerEmail ?? null,
    ownerName: existing.ownerName ?? existing.savedBy ?? null,
    editLogs: mapped.editLogs ?? [],
  };
}
