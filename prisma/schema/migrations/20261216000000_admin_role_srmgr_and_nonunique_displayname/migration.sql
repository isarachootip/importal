-- AlterEnum
ALTER TYPE "OrgLevel" ADD VALUE IF NOT EXISTS 'SR_MGR';

-- DropIndex
DROP INDEX IF EXISTS "User_displayName_key";

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "User_displayName_idx" ON "User"("displayName");
