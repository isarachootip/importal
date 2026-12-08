-- AlterTable
ALTER TABLE "User" ADD COLUMN "isTeamLead" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "productGroup" TEXT;
ALTER TABLE "User" ADD COLUMN "teamColor" TEXT;
ALTER TABLE "User" ADD COLUMN "teamName" TEXT;

-- CreateIndex
CREATE INDEX "User_teamName_idx" ON "User"("teamName");
