-- CreateEnum
CREATE TYPE "TypologyStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "InvestigationTypology" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "pillar" TEXT NOT NULL,
    "pillarLabel" TEXT NOT NULL,
    "sourcePrompt" TEXT NOT NULL,
    "detectionHints" JSONB NOT NULL,
    "suggestedWeight" INTEGER,
    "suggestedActions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "TypologyStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,

    CONSTRAINT "InvestigationTypology_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InvestigationTypology_slug_key" ON "InvestigationTypology"("slug");

-- CreateIndex
CREATE INDEX "InvestigationTypology_status_idx" ON "InvestigationTypology"("status");

-- CreateIndex
CREATE INDEX "InvestigationTypology_createdAt_idx" ON "InvestigationTypology"("createdAt");
