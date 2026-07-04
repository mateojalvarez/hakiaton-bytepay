import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const existing = await prisma.dataset.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Dataset no encontrado" }, { status: 404 });
  }

  await prisma.dataset.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
