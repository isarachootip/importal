import type { TrackerSession } from "@/lib/auth/types";
import { prisma } from "@/lib/db/prisma";
import { applyUpdateExcludeSla } from "@/lib/domain/exclude-sla";
import type { JobRecord, OutboxMail } from "@/lib/domain/job-types";
import { JOB_INCLUDE, mapDbJobToRecord } from "./job-service";

export async function executeUpdateExcludeSla(
  existing: JobRecord,
  payload: { excludeSlaRemark: string | null; excludeSlaNote: string },
  session: TrackerSession,
  today: string
): Promise<{ job: JobRecord; toast: string; mail: OutboxMail | null }> {
  if (session.role !== "import" && session.role !== "admin") {
    throw new Error("ระบุหรือแก้ไข Exclude SLA Remark ได้เฉพาะ Import หรือ Admin เท่านั้น");
  }

  const upd = applyUpdateExcludeSla(existing, {
    excludeSlaRemark: payload.excludeSlaRemark,
    excludeSlaNote: payload.excludeSlaNote,
  });

  const row = await prisma.packagingJob.update({
    where: { id: existing.id },
    data: {
      excludeSlaRemark: upd.job.excludeSlaRemark ?? null,
      excludeSlaNote: upd.job.excludeSlaNote ?? null,
      ...(upd.changes.length > 0
        ? {
            edits: {
              create: {
                editedDate: today,
                actorRole: session.role,
                actorUser: session.userDisplayName,
                changes: upd.changes,
                slaDiff: "",
              },
            },
          }
        : {}),
    },
    include: JOB_INCLUDE,
  });

  return { job: mapDbJobToRecord(row), toast: upd.toastMessage, mail: null };
}
