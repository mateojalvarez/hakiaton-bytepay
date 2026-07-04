import { CATEGORY_LABELS } from "@/lib/detection/evidenceLabels";
import type { FraudCategory } from "@/lib/detection/types";
import { FRAUD_CATEGORIES } from "./types";

export const EXISTING_TYPOLOGIES = [
  {
    slug: "structuring",
    name: "Estructuración",
    description: "Fraccionamiento de montos para operar cerca de umbrales de reporte."
  },
  {
    slug: "hub",
    name: "Hub / cuenta mula",
    description: "Centro de recepción o dispersión hacia muchas contrapartes."
  },
  {
    slug: "pass_through",
    name: "Pass-through",
    description: "Cuenta puente que recibe y egresa fondos rápidamente."
  },
  {
    slug: "circular",
    name: "Cadena circular",
    description: "Movimiento circular de fondos entre billeteras BYT."
  },
  {
    slug: "sofisticada",
    name: "Sofisticada",
    description: "Patrones compuestos o evasión de umbrales simples."
  }
] as const;

export const PILLAR_DESCRIPTIONS: Record<FraudCategory, string> = {
  velocity_structuring:
    "Ráfagas de transacciones, fraccionamiento (structuring/pitufeo), pass-through rápido y umbrales de volumen.",
  transaction_graph:
    "Redes transaccionales: hubs, contrapartes compartidas, cadenas circulares y expansión de contrapartes.",
  device_telemetry:
    "Device fingerprinting, VPN/Tor/datacenter, viaje imposible y sesiones anómalas.",
  behavior_anomaly:
    "Desviaciones de perfil: ratios vs declarado, horarios atípicos, cambios de perfil antes de retiros.",
  risk_architecture:
    "Señales compuestas que recomiendan comandos compensatorios o escalamiento a Compliance."
};

export function getPillarLabel(pillar: FraudCategory): string {
  return CATEGORY_LABELS[pillar] ?? pillar;
}

export function buildCatalogContext(): string {
  const pillars = FRAUD_CATEGORIES.map(
    (key) => `- ${key} (${CATEGORY_LABELS[key]}): ${PILLAR_DESCRIPTIONS[key]}`
  ).join("\n");

  const typologies = EXISTING_TYPOLOGIES.map(
    (item) => `- ${item.slug}: ${item.name} — ${item.description}`
  ).join("\n");

  return `PILARES DISPONIBLES (elegir exactamente uno):\n${pillars}\n\nTIPOLOGÍAS EXISTENTES EN EL MOTOR:\n${typologies}`;
}
