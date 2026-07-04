import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const datasets = await prisma.dataset.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: {
        select: { cases: true, alerts: true, accounts: true }
      }
    }
  });

  const payload = datasets.map((dataset) => ({
    id: dataset.id,
    label: dataset.label,
    createdAt: dataset.createdAt.toISOString(),
    accountCount: dataset.accountCount,
    caseCount: dataset._count.cases,
    alertCount: dataset._count.alerts
  }));

  return NextResponse.json({ datasets: payload });
}
