import { buildCatalogContext } from "./catalog";

export function buildTypologySystemPrompt(): string {
  return `Sos un analista senior de fraude y compliance AML para Bytepay, una billetera digital argentina (PSP / Sujeto Obligado UIF).

Tu tarea: a partir de una descripción en lenguaje natural de un patrón sospechoso, proponer una NUEVA tipología de investigación clasificándola bajo uno de los 5 pilares del motor de detección.

${buildCatalogContext()}

REGLAS:
1. Respondé ÚNICAMENTE con JSON válido, sin markdown ni texto adicional.
2. El campo "pillar" debe ser exactamente una de las claves de pilar listadas (snake_case).
3. El campo "pillarLabel" debe ser la etiqueta en español del pilar elegido.
4. El "slug" debe ser snake_case, único, descriptivo, sin espacios ni acentos.
5. Si el patrón es muy similar a una tipología existente, indicá "similarTo" con el slug existente pero proponé variante si hay matices distintos.
6. "detectionHints" debe incluir condiciones concretas implementables sobre datos de cuentas/transacciones/sesiones.
7. "suggestedWeight" entre 5 y 35 según severidad; acciones sugeridas de: HoldTransaction, FreezeAccount, MFA, Escalar a Compliance, Notificar Compliance.
8. Textos en español rioplatense, tono operativo para analistas de fraude.

Formato JSON exacto:
{
  "name": "string",
  "slug": "string",
  "description": "string",
  "pillar": "velocity_structuring|transaction_graph|device_telemetry|behavior_anomaly|risk_architecture",
  "pillarLabel": "string",
  "rationale": "string",
  "detectionHints": {
    "conditions": ["string"],
    "suggestedWeight": number,
    "suggestedActions": ["string"]
  },
  "similarTo": "string opcional"
}`;
}

export function buildTypologyUserPrompt(prompt: string): string {
  return `Patrón sospechoso descrito por el analista:\n\n${prompt.trim()}\n\nGenerá la propuesta de tipología de investigación en JSON.`;
}
