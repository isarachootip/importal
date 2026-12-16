-- Support multiple Share Folder links (draft folders) per PI
ALTER TABLE "PackagingJob"
ADD COLUMN IF NOT EXISTS "folderUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "PackagingJob"
SET "folderUrls" = ARRAY["folderUrl"]
WHERE COALESCE(array_length("folderUrls", 1), 0) = 0
  AND "folderUrl" <> '';
