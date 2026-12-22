import type { TrackerSession } from "@/lib/auth/types";
import { prisma } from "@/lib/db/prisma";
import type { JobRecord, OutboxMail } from "@/lib/domain/job-types";
import { applyUpdateReleaseSo } from "@/lib/domain/workflow-release-so";
import { JOB_INCLUDE, mapDbJobToRecord } from "./job-service";

export async function executeUpdateReleaseSo(
  existing: JobRecord,
  payload: { soNumber?: string; soReleasedDate: string; note: string },
  session: TrackerSession,
  today: string
): Promise<{ job: JobRecord; toast: string; mail: OutboxMail | null }> {
  if (session.role !== "import" && session.role !== "admin") {
    throw new Error("แก้ไขข้อมูล Release SO ได้เฉพาะ Import หรือ Admin เท่านั้น");
  }
  const upd = applyUpdateReleaseSo(existing, {
    kind: "updateReleaseSo",
    soNumber: payload.soNumber,
    soReleasedDate: payload.soReleasedDate,
    note: payload.note,
    actorRole: session.role,
    today,
  });
  const row = await prisma.packagingJob.update({
    where: { id: existing.id },
    data: {
      soNumber: upd.job.soNumber ?? null,
      soReleasedDate: upd.job.soReleasedDate ?? null,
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
