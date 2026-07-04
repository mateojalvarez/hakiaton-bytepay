-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'ESCALATED', 'CLOSED');

-- CreateEnum
CREATE TYPE "CaseDecision" AS ENUM ('PENDING', 'FALSE_POSITIVE', 'CONFIRM_ROS');

-- CreateEnum
CREATE TYPE "CaseEventType" AS ENUM ('SYSTEM', 'COMMENT', 'STATUS_CHANGE', 'ASSIGNMENT', 'DECISION', 'ACTION');

-- CreateTable
CREATE TABLE "Dataset" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sourceFile" TEXT,
    "accountCount" INTEGER NOT NULL DEFAULT 0,
    "transactionCount" INTEGER NOT NULL DEFAULT 0,
    "sessionCount" INTEGER NOT NULL DEFAULT 0,
    "profileChangeCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Dataset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "titular" TEXT NOT NULL,
    "categoriaDeclarada" TEXT,
    "fechaAlta" TIMESTAMP(3),
    "diasAntiguedad" INTEGER,
    "ingresoDeclaradoMensual" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "montoIngresado30d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "montoEgresado30d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "contrapartesDistintas30d" INTEGER NOT NULL DEFAULT 0,
    "saldoNeto30d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "montoIngresadoBaseline60d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "montoEgresadoBaseline60d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "contrapartesDistintasBaseline60d" INTEGER NOT NULL DEFAULT 0,
    "ratioIngresoDeclarado" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratioEgresoIngreso" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratioMontoVsBase" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratioContrapartesVsBase" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "maxTransacciones10min" INTEGER NOT NULL DEFAULT 0,
    "nTransaccionesCercaUmbral30d" INTEGER NOT NULL DEFAULT 0,
    "alertaSistemaActual" BOOLEAN NOT NULL DEFAULT false,
    "sospechaCuentaMula" BOOLEAN NOT NULL DEFAULT false,
    "falsoPositivoSistemaActual" BOOLEAN NOT NULL DEFAULT false,
    "falsoNegativoSistemaActual" BOOLEAN NOT NULL DEFAULT false,
    "tipoMula" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fechaHora" TIMESTAMP(3) NOT NULL,
    "tipo" TEXT NOT NULL,
    "monto" DOUBLE PRECISION NOT NULL,
    "contraparte" TEXT NOT NULL,
    "canal" TEXT NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fechaHora" TIMESTAMP(3) NOT NULL,
    "deviceId" TEXT NOT NULL,
    "tipoConexion" TEXT NOT NULL,
    "ciudad" TEXT,
    "pais" TEXT,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "accion" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileChange" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "changeId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fechaHora" TIMESTAMP(3) NOT NULL,
    "campoModificado" TEXT NOT NULL,
    "seguidoDeIntentoRetiro1h" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ProfileChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "caseId" TEXT,
    "accountId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "weight" INTEGER NOT NULL,
    "scoreImpact" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "evidence" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Case" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "status" "CaseStatus" NOT NULL DEFAULT 'OPEN',
    "assignee" TEXT,
    "decision" "CaseDecision" NOT NULL DEFAULT 'PENDING',
    "riskScore" INTEGER NOT NULL,
    "detectedTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "suggestedActions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Case_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaseEvent" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "type" "CaseEventType" NOT NULL,
    "author" TEXT NOT NULL DEFAULT 'Sistema',
    "message" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CaseEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Dataset_createdAt_idx" ON "Dataset"("createdAt");

-- CreateIndex
CREATE INDEX "Account_accountId_idx" ON "Account"("accountId");

-- CreateIndex
CREATE INDEX "Account_tipoMula_idx" ON "Account"("tipoMula");

-- CreateIndex
CREATE UNIQUE INDEX "Account_datasetId_accountId_key" ON "Account"("datasetId", "accountId");

-- CreateIndex
CREATE INDEX "Transaction_datasetId_accountId_fechaHora_idx" ON "Transaction"("datasetId", "accountId", "fechaHora");

-- CreateIndex
CREATE INDEX "Transaction_datasetId_contraparte_idx" ON "Transaction"("datasetId", "contraparte");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_datasetId_transactionId_key" ON "Transaction"("datasetId", "transactionId");

-- CreateIndex
CREATE INDEX "Session_datasetId_accountId_fechaHora_idx" ON "Session"("datasetId", "accountId", "fechaHora");

-- CreateIndex
CREATE INDEX "Session_datasetId_deviceId_idx" ON "Session"("datasetId", "deviceId");

-- CreateIndex
CREATE INDEX "Session_tipoConexion_idx" ON "Session"("tipoConexion");

-- CreateIndex
CREATE UNIQUE INDEX "Session_datasetId_sessionId_key" ON "Session"("datasetId", "sessionId");

-- CreateIndex
CREATE INDEX "ProfileChange_datasetId_accountId_fechaHora_idx" ON "ProfileChange"("datasetId", "accountId", "fechaHora");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileChange_datasetId_changeId_key" ON "ProfileChange"("datasetId", "changeId");

-- CreateIndex
CREATE INDEX "Alert_datasetId_accountId_idx" ON "Alert"("datasetId", "accountId");

-- CreateIndex
CREATE INDEX "Alert_severity_idx" ON "Alert"("severity");

-- CreateIndex
CREATE INDEX "Case_status_idx" ON "Case"("status");

-- CreateIndex
CREATE INDEX "Case_riskScore_idx" ON "Case"("riskScore");

-- CreateIndex
CREATE UNIQUE INDEX "Case_datasetId_accountId_key" ON "Case"("datasetId", "accountId");

-- CreateIndex
CREATE INDEX "CaseEvent_caseId_createdAt_idx" ON "CaseEvent"("caseId", "createdAt");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileChange" ADD CONSTRAINT "ProfileChange_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Case" ADD CONSTRAINT "Case_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseEvent" ADD CONSTRAINT "CaseEvent_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
