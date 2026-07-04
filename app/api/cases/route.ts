import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAccountLookup, getDatasetId } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const datasetId = await getDatasetId(searchParams.get("datasetId"));

  if (!datasetId) return NextResponse.json({ dataset: null, cases: [] });

  const [dataset, cases] = await Promise.all([
    prisma.dataset.findUnique({ where: { id: datasetId } }),
    prisma.case.findMany({
      where: { datasetId },
      include: {
        _count: { select: { alerts: true, events: true } }
      },
      orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }]
    })
  ]);
  const accountLookup = await getAccountLookup(datasetId, cases.map((caseItem) => caseItem.accountId));

  return NextResponse.json({
    dataset,
    cases: cases.map((caseItem) => ({
      ...caseItem,
      account: accountLookup.get(caseItem.accountId) ?? null
    }))
  });
}
