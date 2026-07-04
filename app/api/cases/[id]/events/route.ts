import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const eventSchema = z.object({
  message: z.string().trim().min(1),
  author: z.string().trim().optional()
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const payload = eventSchema.parse(await request.json());

  const exists = await prisma.case.findUnique({
    where: { id },
    select: { id: true }
  });

  if (!exists) {
    return NextResponse.json({ error: "Caso no encontrado." }, { status: 404 });
  }

  const event = await prisma.caseEvent.create({
    data: {
      caseId: id,
      type: "COMMENT",
      author: payload.author || "Agente",
      message: payload.message
    }
  });

  return NextResponse.json({ event });
}
