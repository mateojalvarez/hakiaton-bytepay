import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { ingestBytepayWorkbook } from "@/lib/xlsx/ingest";

async function main() {
  const samplePath = process.env.BYTEPAY_SAMPLE_XLSX ?? "/Users/malvarez/Downloads/Muestreo_1_Ampliado.xlsx";
  const buffer = await readFile(samplePath);
  const result = await ingestBytepayWorkbook({
    buffer,
    label: "Muestreo 1 Ampliado",
    sourceFile: basename(samplePath)
  });

  console.log("Seed completado");
  console.log(result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
