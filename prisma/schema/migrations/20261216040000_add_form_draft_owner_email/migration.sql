-- Support per-user multi-draft ownership on FormDraft while preserving legacy drafts

ALTER TABLE "FormDraft"
ADD COLUMN IF NOT EXISTS "ownerEmail" TEXT;

CREATE INDEX IF NOT EXISTS "FormDraft_ownerEmail_updatedAt_idx"
ON "FormDraft"("ownerEmail", "updatedAt");
