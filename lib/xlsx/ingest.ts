import { Prisma } from "@/generated/prisma/client";
import { detectFraud } from "@/lib/detection/engine";
import { prisma } from "@/lib/db";
import { parseBytepayWorkbook } from "./parser";
import type { ParsedWorkbook } from "./types";

const CHUNK_SIZE = 1000;

export type IngestInput = {
  buffer: Buffer;
  label: string;
  sourceFile?: string;
};

export type IngestResult = {
  datasetId: string;
  accountCount: number;
  transactionCount: number;
  sessionCount: number;
  profileChangeCount: number;
  alertCount: number;
  caseCount: number;
};

export async function ingestBytepayWorkbook(input: IngestInput): Promise<IngestResult> {
  const parsed = parseBytepayWorkbook(input.buffer);
  const detection = detectFraud(parsed);

  const dataset = await prisma.dataset.create({
    data: {
      label: input.label,
      sourceFile: input.sourceFile,
      accountCount: parsed.accounts.length,
      transactionCount: parsed.transactions.length,
      sessionCount: parsed.sessions.length,
      profileChangeCount: parsed.profileChanges.length
    }
  });

  await persistRawRows(dataset.id, parsed, detection);

  let alertCount = 0;

  for (const caseDraft of detection.cases) {
    const createdCase = await prisma.case.create({
      data: {
        datasetId: dataset.id,
        accountId: caseDraft.account.accountId,
        riskScore: caseDraft.riskScore,
        detectedTypes: caseDraft.detectedTypes,
        suggestedActions: caseDraft.suggestedActions,
        events: {
          create: {
            type: "SYSTEM",
            message: `Caso generado automaticamente por score ${caseDraft.riskScore}.`,
            metadata: {
              detectedTypes: caseDraft.detectedTypes,
              suggestedActions: caseDraft.suggestedActions
            } as Prisma.InputJsonValue
          }
        }
      }
    });

    await prisma.alert.createMany({
      data: caseDraft.signals.map((signal) => ({
        datasetId: dataset.id,
        caseId: createdCase.id,
        accountId: signal.accountId,
        category: signal.category,
        rule: signal.rule,
        severity: signal.severity,
        weight: signal.weight,
        scoreImpact: signal.weight,
        reason: signal.reason,
        evidence: signal.evidence as Prisma.InputJsonValue
      }))
    });
    alertCount += caseDraft.signals.length;
  }

  return {
    datasetId: dataset.id,
    accountCount: parsed.accounts.length,
    transactionCount: parsed.transactions.length,
    sessionCount: parsed.sessions.length,
    profileChangeCount: parsed.profileChanges.length,
    alertCount,
    caseCount: detection.cases.length
  };
}

async function persistRawRows(
  datasetId: string,
  parsed: ParsedWorkbook,
  detection: ReturnType<typeof detectFraud>
): Promise<void> {
  const signalsByAccount = new Map<string, typeof detection.signals>();
  for (const signal of detection.signals) {
    const group = signalsByAccount.get(signal.accountId) ?? [];
    group.push(signal);
    signalsByAccount.set(signal.accountId, group);
  }

  await createManyInChunks(
    parsed.accounts.map((account) => ({
      datasetId,
      accountId: account.accountId,
      titular: account.titular,
      categoriaDeclarada: account.categoriaDeclarada,
      fechaAlta: account.fechaAlta,
      diasAntiguedad: account.diasAntiguedad,
      ingresoDeclaradoMensual: account.ingresoDeclaradoMensual,
      montoIngresado30d: account.montoIngresado30d,
      montoEgresado30d: account.montoEgresado30d,
      contrapartesDistintas30d: account.contrapartesDistintas30d,
      saldoNeto30d: account.saldoNeto30d,
      montoIngresadoBaseline60d: account.montoIngresadoBaseline60d,
      montoEgresadoBaseline60d: account.montoEgresadoBaseline60d,
      contrapartesDistintasBaseline60d: account.contrapartesDistintasBaseline60d,
      ratioIngresoDeclarado: account.ratioIngresoDeclarado,
      ratioEgresoIngreso: account.ratioEgresoIngreso,
      ratioMontoVsBase: account.ratioMontoVsBase,
      ratioContrapartesVsBase: account.ratioContrapartesVsBase,
      maxTransacciones10min: account.maxTransacciones10min,
      nTransaccionesCercaUmbral30d: account.nTransaccionesCercaUmbral30d,
      alertaSistemaActual: account.alertaSistemaActual,
      sospechaCuentaMula: account.sospechaCuentaMula,
      falsoPositivoSistemaActual: account.falsoPositivoSistemaActual,
      falsoNegativoSistemaActual: account.falsoNegativoSistemaActual,
      tipoMula: account.tipoMula,
      riskScore: detection.accountScores.get(account.accountId) ?? 0,
      signals: (signalsByAccount.get(account.accountId) ?? []) as Prisma.InputJsonValue
    })),
    (data) => prisma.account.createMany({ data })
  );

  await createManyInChunks(
    parsed.transactions.map((transaction) => ({
      datasetId,
      transactionId: transaction.transactionId,
      accountId: transaction.accountId,
      fechaHora: transaction.fechaHora,
      tipo: transaction.tipo,
      monto: transaction.monto,
      contraparte: transaction.contraparte,
      canal: transaction.canal
    })),
    (data) => prisma.transaction.createMany({ data })
  );

  await createManyInChunks(
    parsed.sessions.map((session) => ({
      datasetId,
      sessionId: session.sessionId,
      accountId: session.accountId,
      fechaHora: session.fechaHora,
      deviceId: session.deviceId,
      tipoConexion: session.tipoConexion,
      ciudad: session.ciudad,
      pais: session.pais,
      latitud: session.latitud,
      longitud: session.longitud,
      accion: session.accion
    })),
    (data) => prisma.session.createMany({ data })
  );

  await createManyInChunks(
    parsed.profileChanges.map((change) => ({
      datasetId,
      changeId: change.changeId,
      accountId: change.accountId,
      fechaHora: change.fechaHora,
      campoModificado: change.campoModificado,
      seguidoDeIntentoRetiro1h: change.seguidoDeIntentoRetiro1h
    })),
    (data) => prisma.profileChange.createMany({ data })
  );
}

async function createManyInChunks<T>(
  rows: T[],
  createMany: (rows: T[]) => Promise<unknown>
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    await createMany(rows.slice(i, i + CHUNK_SIZE));
  }
}
