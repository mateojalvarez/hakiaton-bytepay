import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { typologyProposalSchema } from "@/lib/typologies/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const proposal = typologyProposalSchema.parse(body);

    if (!proposal.sourcePrompt || proposal.sourcePrompt.length < 20) {
      return NextResponse.json(
        { error: "sourcePrompt es obligatorio y debe tener al menos 20 caracteres." },
        { status: 400 }
      );
    }

    const existing = await prisma.investigationTypology.findUnique({
      where: { slug: proposal.slug }
    });

    if (existing) {
      return NextResponse.json(
        { error: `Ya existe una tipología con slug "${proposal.slug}".` },
        { status: 409 }
      );
    }

    const record = await prisma.investigationTypology.create({
      data: {
        slug: proposal.slug,
        name: proposal.name,
        description: proposal.description,
        pillar: proposal.pillar,
        pillarLabel: proposal.pillarLabel,
        sourcePrompt: proposal.sourcePrompt,
        detectionHints: proposal.detectionHints,
        suggestedWeight: proposal.detectionHints.suggestedWeight,
        suggestedActions: proposal.detectionHints.suggestedActions,
        status: "PENDING_APPROVAL"
      }
    });

    return NextResponse.json({ id: record.id, status: record.status, slug: record.slug });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo confirmar la tipología." },
      { status: 500 }
    );
  }
}
