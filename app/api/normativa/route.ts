import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  norma: z.string().min(1),
  resultado: z.enum(["OK", "WARN", "PENDING"]),
  link: z.string().optional()
});

export async function GET() {
  const entries = await prisma.normativeCheckLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50
  });

  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const entry = await prisma.normativeCheckLog.create({
    data: {
      norma: parsed.data.norma,
      resultado: parsed.data.resultado,
      link: parsed.data.link || null
    }
  });

  return NextResponse.json({ entry }, { status: 201 });
}
