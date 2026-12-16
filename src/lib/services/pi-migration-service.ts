import type { PrismaClient } from "@prisma/client";
import {
  allocateDailyPiNumber,
  formatPiDatePrefix,
  isLegacyDemoPiNumber,
  isValidPiNumber,
} from "@/lib/domain/pi-number";

/**
 * Idempotently upgrades legacy demo PI numbers (`PI-YYMM-NNN`) in PostgreSQL
 * to the `yymmddxxxx` format while preserving existing valid PI numbers.
 */
export async function migrateLegacyDemoPiNumbers(prisma: PrismaClient): Promise<number> {
  const jobs = await prisma.packagingJob.findMany({
    select: { id: true, jobCode: true, piNumber: true, piDate: true, folderUrl: true },
    orderBy: [{ piDate: "asc" }, { jobCode: "asc" }],
  });

  const legacyJobs = jobs.filter((j) => isLegacyDemoPiNumber(j.piNumber));
  if (legacyJobs.length === 0) return 0;

  const counters = new Map<string, number>();
  for (const job of jobs) {
    if (!isValidPiNumber(job.piNumber)) continue;
    const prefix = job.piNumber.slice(0, 6);
    const running = Number(job.piNumber.slice(6, 10));
    counters.set(prefix, Math.max(counters.get(prefix) ?? 0, running));
  }

  for (const job of legacyJobs) {
    const oldPi = job.piNumber;
    const prefix = formatPiDatePrefix(job.piDate);
    if (!counters.has(prefix)) counters.set(prefix, 0);
    const newPi = allocateDailyPiNumber(job.piDate, counters);
    const nextFolder = job.folderUrl.endsWith(`/${oldPi}`)
      ? `${job.folderUrl.slice(0, -oldPi.length)}${newPi}`
      : job.folderUrl;

    await prisma.packagingJob.update({
      where: { id: job.id },
      data: { piNumber: newPi, folderUrl: nextFolder },
    });

    const relatedMails = await prisma.emailOutbox.findMany({
      where: { piNumber: oldPi },
      select: { id: true, subject: true },
    });
    for (const mail of relatedMails) {
      await prisma.emailOutbox.update({
        where: { id: mail.id },
        data: {
          piNumber: newPi,
          subject: mail.subject.split(oldPi).join(newPi),
        },
      });
    }
  }

  return legacyJobs.length;
}
