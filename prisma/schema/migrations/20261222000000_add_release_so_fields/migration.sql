-- Add Release SO (Sales Order / Container Release) tracking fields to PackagingJob
ALTER TABLE "PackagingJob"
ADD COLUMN IF NOT EXISTS "soNumber" TEXT,
ADD COLUMN IF NOT EXISTS "soReleasedDate" TEXT;
