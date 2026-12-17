import type { FormDraft, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { DraftAccessStaffEntry } from "@/lib/domain/create-drafts";
import { parseDraftEditLogs } from "@/lib/domain/draft-diff";
import { computeNextJobNo, formatJobNoDatePrefix, JOB_NO_PREFIX } from "@/lib/domain/job-number";
import type { DraftData } from "@/lib/domain/job-types";

export async function fetchDraftAccessStaff(): Promise<DraftAccessStaffEntry[]> {
  const rows = await prisma.user.findMany({
    where: { isActive: true },
    select: { email: true, role: true, orgLevel: true, teamName: true, isActive: true },
  });
  return rows.map((u) => ({
    email: u.email,
    role: u.role.toLowerCase(),
    orgLevel: u.orgLevel,
    teamName: u.teamName,
    isActive: u.isActive,
  }));
}

export function mapDbDraftToData(d: FormDraft): DraftData {
  return {
    key: d.draftKey,
    jobNo: d.jobNo ?? null,
    ownerEmail: d.ownerEmail,
    ownerName: d.ownerName ?? d.savedBy,
    v: (d.values as Record<string, string | boolean>) ?? {},
    files: d.fileNames,
    editLogs: parseDraftEditLogs(d.editLogs),
    d: d.savedDate,
    t: d.savedTime,
    by: d.savedBy,
    updatedAt: d.updatedAt.toISOString(),
  };
}

export async function allocateCombinedNextJobNo(
  tx: Prisma.TransactionClient,
  today: string
): Promise<string> {
  const datePrefix = `${JOB_NO_PREFIX}${formatJobNoDatePrefix(today)}`;
  const [jobRows, draftRows] = await Promise.all([
    tx.packagingJob.findMany({
      where: { jobNo: { startsWith: datePrefix } },
      select: { jobNo: true },
    }),
    tx.formDraft.findMany({
      where: { jobNo: { startsWith: datePrefix } },
      select: { jobNo: true },
    }),
  ]);
  const existing = [
    ...jobRows.map((r) => r.jobNo),
    ...draftRows.map((r) => r.jobNo).filter((v): v is string => Boolean(v)),
  ];
  return computeNextJobNo(today, existing);
}
