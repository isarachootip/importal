import type { PrismaClient } from "@prisma/client";
import {
  allocateDailyPiNumber,
  formatPiDatePrefix,
  isBareNumericPiNumber,
  isLegacyDemoPiNumber,
  isValidPiNumber,
  PI_PREFIX,
} from "@/lib/domain/pi-number";

/**
 * Idempotently upgrades legacy PI numbers (`PI-YYMM-NNN` and bare `yymmddxxxx`)
 * in PostgreSQL to `PIyymmddxxxx` while preserving existing valid PI numbers.
 */
export async function migrateLegacyDemoPiNumbers(prisma: PrismaClient): Promise<number> {
  const jobs = await prisma.packagingJob.findMany({
    select: { id: true, jobCode: true, piNumber: true, piDate: true, folderUrl: true, folderUrls: true },
    orderBy: [{ piDate: "asc" }, { jobCode: "asc" }],
  });

  const toUpgrade = jobs.filter(
    (j) => isBareNumericPiNumber(j.piNumber) || isLegacyDemoPiNumber(j.piNumber)
  );
  if (toUpgrade.length === 0) return 0;

  const usedPis = new Set<string>();
  const counters = new Map<string, number>();
  for (const job of jobs) {
    if (!isValidPiNumber(job.piNumber)) continue;
    usedPis.add(job.piNumber);
    const digits = job.piNumber.slice(PI_PREFIX.length);
    const prefix = digits.slice(0, 6);
    const running = Number(digits.slice(6, 10));
    counters.set(prefix, Math.max(counters.get(prefix) ?? 0, running));
  }

  for (const job of toUpgrade) {
    const oldPi = job.piNumber;
    let newPi: string;

    if (isBareNumericPiNumber(oldPi) && !usedPis.has(`${PI_PREFIX}${oldPi}`)) {
      newPi = `${PI_PREFIX}${oldPi}`;
      const prefix = oldPi.slice(0, 6);
      const running = Number(oldPi.slice(6, 10));
      counters.set(prefix, Math.max(counters.get(prefix) ?? 0, running));
    } else {
      const prefix = formatPiDatePrefix(job.piDate);
      if (!counters.has(prefix)) counters.set(prefix, 0);
      newPi = allocateDailyPiNumber(job.piDate, counters);
      while (usedPis.has(newPi)) {
        newPi = allocateDailyPiNumber(job.piDate, counters);
      }
    }
    usedPis.add(newPi);

    const replacePiSuffix = (url: string) =>
      url.endsWith(`/${oldPi}`) ? `${url.slice(0, -oldPi.length)}${newPi}` : url;
    const nextFolder = replacePiSuffix(job.folderUrl);
    const nextFolders = (job.folderUrls.length > 0 ? job.folderUrls : [job.folderUrl]).map(replacePiSuffix);

    await prisma.packagingJob.update({
      where: { id: job.id },
      data: { piNumber: newPi, folderUrl: nextFolder, folderUrls: nextFolders },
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

  return toUpgrade.length;
}
