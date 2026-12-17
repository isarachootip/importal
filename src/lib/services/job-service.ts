import { Prisma } from "@prisma/client";
import type { z } from "zod";
import type { TrackerSession } from "@/lib/auth/types";
import { prisma } from "@/lib/db/prisma";
import type { JobRecord, OutboxMail } from "@/lib/domain/job-types";
import { isSdeptAllowedForUser } from "@/lib/domain/team-access";
import { todayBangkok } from "@/lib/domain/working-days";
import type { JobFormSchema } from "@/lib/validations/aw-schemas";
import { ApiError } from "./api-helpers";
import { allocateCombinedNextJobNo, fetchDraftAccessStaff } from "./draft-helpers";
import { consumeSubmittedCreateDraft } from "./draft-service";
import { dispatchJobNotification } from "./email-service";
import {
  type DbJobWithRelations,
  fetchHolidaySet,
  JOB_INCLUDE,
  mapDbJobToRecord,
} from "./job-mapper";

export { editExistingJob } from "./job-edit-service";
export { fetchHolidaySet, JOB_INCLUDE, mapDbJobToRecord } from "./job-mapper";

export async function listAllJobs(): Promise<JobRecord[]> {
  const rows = await prisma.packagingJob.findMany({
    include: JOB_INCLUDE,
    orderBy: { piDate: "desc" },
  });
  return rows.map(mapDbJobToRecord);
}

export async function getJobByIdOrCode(idOrCode: string): Promise<JobRecord | null> {
  const row = await prisma.packagingJob.findFirst({
    where: { OR: [{ id: idOrCode }, { jobNo: idOrCode }, { piNumber: idOrCode }] },
    include: JOB_INCLUDE,
  });
  return row ? mapDbJobToRecord(row) : null;
}

export async function createNewJob(
  input: z.infer<typeof JobFormSchema>,
  session: TrackerSession
): Promise<{ job: JobRecord; mail: OutboxMail | null }> {
  if (session.role !== "import" && session.role !== "mgmt" && session.role !== "admin") {
    throw new ApiError(403, "การแจ้งงานใหม่ทำได้โดย Import เท่านั้น");
  }
  const allowed = isSdeptAllowedForUser(
    {
      email: session.userEmail,
      displayName: session.userDisplayName,
      role: session.role,
      orgLevel: session.orgLevel,
      teamName: session.teamName,
      sdeptCodes: session.sdeptCodes,
      isAdmin: session.isAdmin,
    },
    input.sdepts
  );
  if (!allowed) {
    throw new ApiError(
      403,
      `ไม่สามารถแจ้งงานนอกกลุ่มสินค้าที่รับผิดชอบได้${session.teamName ? ` (ทีม ${session.teamName})` : ""}`
    );
  }
  const today = todayBangkok();
  const staffList = input.draftKey ? await fetchDraftAccessStaff() : [];
  let created: DbJobWithRelations | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      created = await prisma.$transaction(async (tx) => {
        const consumed = await consumeSubmittedCreateDraft(tx, input.draftKey, session, staffList);
        let nextJobNo = consumed?.jobNo ?? null;
        if (nextJobNo) {
          const exists = await tx.packagingJob.findUnique({
            where: { jobNo: nextJobNo },
            select: { id: true },
          });
          if (exists) nextJobNo = null;
        }
        if (!nextJobNo) {
          nextJobNo = await allocateCombinedNextJobNo(tx, today);
        }

        const ownerStaff = consumed?.ownerEmail
          ? staffList.find((u) => u.email.toLowerCase() === consumed.ownerEmail?.toLowerCase())
          : undefined;
        const resolvedImporter =
          ownerStaff?.role === "import" && consumed?.ownerName
            ? consumed.ownerName
            : session.role === "import"
              ? session.userDisplayName
              : consumed?.ownerName || "คุณหมู";

        const confirmedByOther =
          consumed?.ownerEmail &&
          consumed.ownerEmail.toLowerCase() !== session.userEmail.toLowerCase();
        const historyNote = confirmedByOther
          ? `ยืนยันส่งงานด้วยเลขที่ PI โดย ${session.userDisplayName} (${session.roleName}) แทน ${consumed.ownerName ?? consumed.ownerEmail}`
          : "";

        const migratedEdits = (consumed?.editLogs ?? []).map((log) => ({
          editedDate: log.d,
          actorRole: log.by,
          actorUser: `${log.user} (ฉบับร่าง ${log.t} น.)`,
          changes: log.ch,
          slaDiff: "",
        }));

        return tx.packagingJob.create({
          data: {
            jobNo: nextJobNo,
            piNumber: input.pi,
            piDate: input.piDate,
            bu: input.bu,
            supplier: input.supplier,
            brand: input.brand,
            patternId: input.pattern,
            sdeptCodes: input.sdepts,
            itemCount: input.items,
            license: input.license,
            packages: input.packages,
            importerName: resolvedImporter,
            designerName: input.designer,
            briefRequired: input.brief,
            folderUrl: input.folder,
            folderUrls: input.folders,
            subDrafts: input.subDrafts as unknown as Prisma.InputJsonValue,
            history: {
              create: {
                seq: 0,
                subStatus: "Info Checking",
                actionDate: today,
                actorRole: "import",
                actionTitle: "แจ้งงานออกแบบ (Create Job)",
                note: historyNote,
                mark: "create",
              },
            },
            ...(migratedEdits.length > 0 ? { edits: { create: migratedEdits } } : {}),
          },
          include: JOB_INCLUDE,
        });
      });
      break;
    } catch (err) {
      const isUniqueClash =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!isUniqueClash || attempt === 4) throw err;
    }
  }

  if (!created) throw new ApiError(500, "ไม่สามารถสร้างเลขที่ Job No. อัตโนมัติได้ กรุณาลองใหม่");

  const job = mapDbJobToRecord(created);
  const holidays = await fetchHolidaySet();
  const mail = await dispatchJobNotification(job, "_create", today, holidays);
  return { job, mail };
}
