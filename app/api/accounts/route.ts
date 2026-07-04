import { NextResponse } from "next/server";
import { classifyEbr, ebrSegmentLabel } from "@/lib/detection/ebr";
import { prisma } from "@/lib/db";
import { getDatasetId } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const datasetId = await getDatasetId(searchParams.get("datasetId"));

  if (!datasetId) {
    return NextResponse.json({ accounts: [] });
  }

  const accounts = await prisma.account.findMany({
    where: { datasetId },
    select: {
      accountId: true,
      titular: true,
      categoriaDeclarada: true,
      riskScore: true,
      signals: true,
      sospechaCuentaMula: true,
      tipoMula: true,
      montoIngresado30d: true,
      montoEgresado30d: true,
      saldoNeto30d: true,
      ratioIngresoDeclarado: true,
      ratioEgresoIngreso: true,
      ratioMontoVsBase: true,
      contrapartesDistintas30d: true
    },
    orderBy: { accountId: "asc" }
  });

  const payload = accounts.map((account) => {
    const ebr = classifyEbr(account.montoIngresado30d);
    return {
      accountId: account.accountId,
      titular: account.titular,
      categoriaDeclarada: account.categoriaDeclarada,
      riskScore: account.riskScore,
      signals: account.signals,
      sospechaCuentaMula: account.sospechaCuentaMula,
      tipoMula: account.tipoMula,
      montoIngresado30d: account.montoIngresado30d,
      montoEgresado30d: account.montoEgresado30d,
      saldoNeto30d: account.saldoNeto30d,
      ratioIngresoDeclarado: account.ratioIngresoDeclarado,
      ratioEgresoIngreso: account.ratioEgresoIngreso,
      ratioMontoVsBase: account.ratioMontoVsBase,
      contrapartesDistintas30d: account.contrapartesDistintas30d,
      ebrSegment: ebr.segment,
      ebrSegmentLabel: ebrSegmentLabel(ebr.segment),
      needsReprofile: ebr.needsReprofile
    };
  });

  return NextResponse.json({ accounts: payload, datasetId });
}
