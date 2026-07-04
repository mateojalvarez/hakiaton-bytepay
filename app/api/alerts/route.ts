import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAccountLookup, getDatasetId } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const datasetId = await getDatasetId(searchParams.get("datasetId"));

  if (!datasetId) return NextResponse.json({ dataset: null, alerts: [] });

  const [dataset, alerts] = await Promise.all([
    prisma.dataset.findUnique({ where: { id: datasetId } }),
    prisma.alert.findMany({
      where: { datasetId },
      include: { case: true },
      orderBy: [{ severity: "desc" }, { createdAt: "desc" }]
    })
  ]);
  const accountLookup = await getAccountLookup(datasetId, alerts.map((alert) => alert.accountId));

  return NextResponse.json({
    dataset,
    alerts: alerts.map((alert) => ({
      ...alert,
      account: accountLookup.get(alert.accountId) ?? null
    }))
  });
}
