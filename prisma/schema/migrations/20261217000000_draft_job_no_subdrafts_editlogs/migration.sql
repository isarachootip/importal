-- Add reserved Job No., ownerName, and editLogs on FormDraft
-- Add structured subDrafts on PackagingJob (keeping folderUrl & folderUrls in sync)

ALTER TABLE "FormDraft"
ADD COLUMN IF NOT EXISTS "jobNo" TEXT,
ADD COLUMN IF NOT EXISTS "ownerName" TEXT,
ADD COLUMN IF NOT EXISTS "editLogs" JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS "FormDraft_jobNo_key"
ON "FormDraft"("jobNo");

ALTER TABLE "PackagingJob"
ADD COLUMN IF NOT EXISTS "subDrafts" JSONB NOT NULL DEFAULT '[]'::jsonb;
