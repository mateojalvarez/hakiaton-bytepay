import { NextResponse } from "next/server";
import { generateTypologyFromPrompt } from "@/lib/typologies/generator";
import { generateRequestSchema } from "@/lib/typologies/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { prompt } = generateRequestSchema.parse(body);
    const proposal = await generateTypologyFromPrompt(prompt);

    return NextResponse.json({ proposal });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar la tipología.";
    const status = message.includes("20 caracteres") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
