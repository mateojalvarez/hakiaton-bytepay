import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { typologyStatusSchema } from "@/lib/typologies/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const status = statusParam ? typologyStatusSchema.parse(statusParam) : undefined;

    const typologies = await prisma.investigationTypology.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ typologies });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron listar las tipologías." },
      { status: 500 }
    );
  }
}
