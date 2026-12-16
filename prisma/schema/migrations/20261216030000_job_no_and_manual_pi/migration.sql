-- Promote internal jobCode to auto-generated Job No. (`JOB` + yymmdd + 4-digit running)
-- and allow manual, non-unique Supplier PI Numbers.

ALTER TABLE "PackagingJob" RENAME COLUMN "jobCode" TO "jobNo";

DROP INDEX IF EXISTS "PackagingJob_jobCode_key";
CREATE UNIQUE INDEX IF NOT EXISTS "PackagingJob_jobNo_key" ON "PackagingJob"("jobNo");

DROP INDEX IF EXISTS "PackagingJob_piNumber_key";
CREATE INDEX IF NOT EXISTS "PackagingJob_piNumber_idx" ON "PackagingJob"("piNumber");

ALTER TABLE "EmailOutbox"
ADD COLUMN IF NOT EXISTS "jobNo" TEXT NOT NULL DEFAULT '';
