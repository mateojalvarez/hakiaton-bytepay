import { NextResponse } from "next/server";
import { ingestBytepayWorkbook } from "@/lib/xlsx/ingest";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const label = String(formData.get("label") || "Muestreo antifraude").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Debe adjuntarse un archivo xlsx en el campo file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await ingestBytepayWorkbook({
      buffer,
      label: label || file.name,
      sourceFile: file.name
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo ingerir el archivo." },
      { status: 500 }
    );
  }
}
