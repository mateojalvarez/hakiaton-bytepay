import { CaseDecision, CaseStatus, Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const patchSchema = z.object({
  status: z.nativeEnum(CaseStatus).optional(),
  assignee: z.string().trim().nullable().optional(),
  decision: z.nativeEnum(CaseDecision).optional(),
  action: z.string().trim().optional()
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const caseItem = await prisma.case.findUnique({
    where: { id },
    include: {
      alerts: { orderBy: [{ severity: "desc" }, { weight: "desc" }] },
      events: { orderBy: { createdAt: "desc" } },
      dataset: true
    }
  });

  if (!caseItem) {
    return NextResponse.json({ error: "Caso no encontrado." }, { status: 404 });
  }

  const account = await prisma.account.findUnique({
    where: {
      datasetId_accountId: {
        datasetId: caseItem.datasetId,
        accountId: caseItem.accountId
      }
    }
  });
  const [transactions, sessions, profileChanges] = await Promise.all([
    prisma.transaction.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" },
      take: 40
    }),
    prisma.session.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" },
      take: 20
    }),
    prisma.profileChange.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" }
    })
  ]);

  return NextResponse.json({ case: caseItem, account, transactions, sessions, profileChanges });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = patchSchema.parse(await request.json());
  const current = await prisma.case.findUnique({ where: { id } });

  if (!current) {
    return NextResponse.json({ error: "Caso no encontrado." }, { status: 404 });
  }

  const events: Prisma.CaseEventCreateWithoutCaseInput[] = [];

  if (payload.status && payload.status !== current.status) {
    events.push({
      type: "STATUS_CHANGE",
      author: "Agente",
      message: `Estado actualizado de ${current.status} a ${payload.status}.`
    });
  }

  if (payload.assignee !== undefined && payload.assignee !== current.assignee) {
    events.push({
      type: "ASSIGNMENT",
      author: "Agente",
      message: payload.assignee ? `Caso asignado a ${payload.assignee}.` : "Caso sin agente asignado."
    });
  }

  if (payload.decision && payload.decision !== current.decision) {
    events.push({
      type: "DECISION",
      author: "Agente",
      message: `Decision registrada: ${payload.decision}.`
    });
  }

  if (payload.action) {
    events.push({
      type: "ACTION",
      author: "Agente",
      message: `Accion aplicada: ${payload.action}.`
    });
  }

  const updated = await prisma.case.update({
    where: { id },
    data: {
      status: payload.status,
      assignee: payload.assignee,
      decision: payload.decision,
      events: events.length > 0 ? { create: events } : undefined
    },
    include: {
      alerts: true,
      events: { orderBy: { createdAt: "desc" } }
    }
  });

  return NextResponse.json({ case: updated });
}
