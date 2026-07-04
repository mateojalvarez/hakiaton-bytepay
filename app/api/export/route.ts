import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import { getAccountLookup, getDatasetId } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const datasetId = await getDatasetId(searchParams.get("datasetId"));

  if (!datasetId) {
    return NextResponse.json({ error: "No hay dataset para exportar." }, { status: 404 });
  }

  const dataset = await prisma.dataset.findUnique({ where: { id: datasetId } });
  const cases = await prisma.case.findMany({
    where: { datasetId },
    include: {
      alerts: { orderBy: [{ severity: "desc" }, { weight: "desc" }] },
      events: { orderBy: { createdAt: "desc" }, take: 1 }
    },
    orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }]
  });
  const accountLookup = await getAccountLookup(datasetId, cases.map((caseItem) => caseItem.accountId));

  const summaryRows = cases.map((caseItem) => {
    const account = accountLookup.get(caseItem.accountId);
    return {
      caso_id: caseItem.id,
      cuenta_id: caseItem.accountId,
      titular: account?.titular ?? "",
      categoria_declarada: account?.categoriaDeclarada ?? "",
      score: caseItem.riskScore,
      estado: caseItem.status,
      decision: caseItem.decision,
      asignado_a: caseItem.assignee ?? "",
      tipologias: caseItem.detectedTypes.join(", "),
      acciones_sugeridas: caseItem.suggestedActions.join(", "),
      cantidad_alertas: caseItem.alerts.length,
      monto_ingresado_30d: account?.montoIngresado30d ?? 0,
      monto_egresado_30d: account?.montoEgresado30d ?? 0,
      ratio_ingreso_declarado: account?.ratioIngresoDeclarado ?? 0,
      ratio_monto_vs_base: account?.ratioMontoVsBase ?? 0,
      ultimo_evento: caseItem.events[0]?.message ?? "",
      creado: caseItem.createdAt
    };
  });

  const evidenceRows = cases.flatMap((caseItem) =>
    caseItem.alerts.map((alert) => ({
      caso_id: caseItem.id,
      cuenta_id: alert.accountId,
      categoria: alert.category,
      regla: alert.rule,
      severidad: alert.severity,
      peso: alert.weight,
      razon: alert.reason,
      evidencia_json: JSON.stringify(alert.evidence)
    }))
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), "Alertas_Casos");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(evidenceRows), "Evidencia");

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }) as Buffer;
  const filename = `bytepay_alertas_${slug(dataset?.label ?? "dataset")}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`
    }
  });
}

function slug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}
