-- Add Exclude SLA Remark fields to PackagingJob
ALTER TABLE "PackagingJob"
ADD COLUMN IF NOT EXISTS "excludeSlaRemark" TEXT,
ADD COLUMN IF NOT EXISTS "excludeSlaNote" TEXT;
