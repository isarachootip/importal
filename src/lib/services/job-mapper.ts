import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { SubStatus } from "@/lib/domain/aw-constants";
import {
  parseUnknownSubDrafts,
  resolveFolderLinks,
  resolveSubDrafts,
} from "@/lib/domain/folder-links";
import type { HistoryMark, JobRecord } from "@/lib/domain/job-types";
import { HOL_DEFAULT } from "@/lib/domain/working-days";

export const JOB_INCLUDE = {
  history: { orderBy: { seq: "asc" as const } },
  edits: { orderBy: { createdAt: "desc" as const } },
  files: { orderBy: { createdAt: "asc" as const } },
  skus: { orderBy: { seq: "asc" as const } },
} satisfies Prisma.PackagingJobInclude;

export type DbJobWithRelations = Prisma.PackagingJobGetPayload<{
  include: typeof JOB_INCLUDE;
}>;

export function mapDbJobToRecord(row: DbJobWithRelations): JobRecord {
  const sdepts = row.sdeptCodes.length > 0 ? row.sdeptCodes : [102];
  const parsedSubDrafts = parseUnknownSubDrafts(row.subDrafts);
  const subDrafts = resolveSubDrafts(row.folderUrl, row.folderUrls, parsedSubDrafts);
  const folders =
    subDrafts.length > 0
      ? subDrafts.map((s) => s.url)
      : resolveFolderLinks(row.folderUrl, row.folderUrls);
  return {
    id: row.id,
    jobNo: row.jobNo,
    pi: row.piNumber,
    piDate: row.piDate,
    bu: row.bu,
    supplier: row.supplier,
    brand: row.brand,
    pattern: row.patternId,
    sdept: sdepts[0]!,
    sdepts,
    folder: folders[0] ?? row.folderUrl,
    folders,
    subDrafts,
    items: row.itemCount,
    license: row.license,
    packages: row.packages,
    importer: row.importerName,
    designer: row.designerName,
    brief: row.briefRequired === "Y" ? "Y" : "N",
    photo: row.hasPhotoShoot,
    leadtime: row.leadtimeDays,
    poNumber: row.poNumber,
    soNumber: row.soNumber,
    soReleasedDate: row.soReleasedDate,
    excludeSlaRemark: row.excludeSlaRemark,
    excludeSlaNote: row.excludeSlaNote,
    skuFile: row.skuFileName,
    history: row.history.map((h) => ({
      id: h.id,
      sub: h.subStatus as SubStatus,
      d: h.actionDate,
      by: h.actorRole,
      act: h.actionTitle,
      note: h.note,
      mark: (h.mark as HistoryMark | null) ?? null,
    })),
    edits: row.edits.map((e) => ({
      id: e.id,
      d: e.editedDate,
      by: e.actorRole,
      user: e.actorUser,
      ch: e.changes,
      sla: e.slaDiff,
    })),
    files: row.files.map((f) => ({
      id: f.id,
      name: f.fileName,
      storageKey: f.storageKey,
      link: f.isLink,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
      by: f.uploadedByRole,
      d: f.uploadedDate,
    })),
    skus: row.skus.map((s) => ({
      id: s.id,
      sku: s.skuCode,
      created: s.mmsCreatedDate,
      gr: s.goodsReceivedDate,
    })),
  };
}

export async function fetchHolidaySet(): Promise<Set<string>> {
  const rows = await prisma.companyHoliday.findMany({ select: { date: true } });
  return new Set(rows.length > 0 ? rows.map((r) => r.date) : HOL_DEFAULT);
}
