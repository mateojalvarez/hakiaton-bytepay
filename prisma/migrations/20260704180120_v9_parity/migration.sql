-- CreateEnum
CREATE TYPE "NormativeCheckResult" AS ENUM ('OK', 'WARN', 'PENDING');

-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "riskScore" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "signals" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "NormativeCheckLog" (
    "id" TEXT NOT NULL,
    "norma" TEXT NOT NULL,
    "resultado" "NormativeCheckResult" NOT NULL,
    "link" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NormativeCheckLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NormativeCheckLog_createdAt_idx" ON "NormativeCheckLog"("createdAt");
