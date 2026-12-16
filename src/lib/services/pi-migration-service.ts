import type { PrismaClient } from "@prisma/client";
import {
  allocateDailyJobNo,
  formatJobNoDatePrefix,
  isValidJobNo,
  JOB_NO_PREFIX,
} from "@/lib/domain/job-number";

/**
 * Idempotently upgrades legacy `jobNo` values (such as `J1001`) in PostgreSQL
 * to `JOByymmddxxxx` while preserving existing Supplier `piNumber` values intact,
 * and backfills `EmailOutbox.jobNo` where empty.
 */
export async function migrateLegacyJobNumbers(prisma: PrismaClient): Promise<number> {
  const jobs = await prisma.packagingJob.findMany({
    select: { id: true, jobNo: true, piNumber: true, piDate: true },
    orderBy: [{ piDate: "asc" }, { createdAt: "asc" }],
  });

  const usedJobNos = new Set<string>();
  const counters = new Map<string, number>();
  for (const job of jobs) {
    if (!isValidJobNo(job.jobNo)) continue;
    usedJobNos.add(job.jobNo);
    const digits = job.jobNo.slice(JOB_NO_PREFIX.length);
    const prefix = digits.slice(0, 6);
    const running = Number(digits.slice(6, 10));
    counters.set(prefix, Math.max(counters.get(prefix) ?? 0, running));
  }

  const toUpgrade = jobs.filter((j) => !isValidJobNo(j.jobNo));
  const idToJobNo = new Map<string, string>();
  for (const job of jobs) {
    if (isValidJobNo(job.jobNo)) idToJobNo.set(job.id, job.jobNo);
  }

  for (const job of toUpgrade) {
    const prefix = formatJobNoDatePrefix(job.piDate);
    if (!counters.has(prefix)) counters.set(prefix, 0);
    let nextJobNo = allocateDailyJobNo(job.piDate, counters);
    while (usedJobNos.has(nextJobNo)) {
      nextJobNo = allocateDailyJobNo(job.piDate, counters);
    }
    usedJobNos.add(nextJobNo);
    idToJobNo.set(job.id, nextJobNo);

    await prisma.packagingJob.update({
      where: { id: job.id },
      data: { jobNo: nextJobNo },
    });
  }

  const emptyOutbox = await prisma.emailOutbox.findMany({
    where: { jobNo: "" },
    select: { id: true, jobId: true },
  });
  for (const mail of emptyOutbox) {
    const resolvedJobNo = mail.jobId ? idToJobNo.get(mail.jobId) : undefined;
    if (!resolvedJobNo) continue;
    await prisma.emailOutbox.update({
      where: { id: mail.id },
      data: { jobNo: resolvedJobNo },
    });
  }

  return toUpgrade.length;
}
