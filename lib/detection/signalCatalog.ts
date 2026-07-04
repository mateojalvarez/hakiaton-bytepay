export type SignalCatalogEntry = {
  rule: string;
  label: string;
  weight: number;
};

export const SIGNAL_CATALOG: SignalCatalogEntry[] = [
  { rule: "declared-income-ratio", label: "Ingreso 30d > 3x lo declarado", weight: 25 },
  { rule: "many-counterparties", label: "Contrapartes distintas > 12", weight: 20 },
  { rule: "counterparty-expansion", label: "Expansión súbita de contrapartes vs. baseline (>3x)", weight: 20 },
  { rule: "volume-vs-baseline", label: "Salto de volumen vs. baseline (>5x)", weight: 15 },
  { rule: "near-reporting-limit", label: "Fraccionamiento cerca del umbral de reporte (≥3 operaciones)", weight: 20 },
  { rule: "incoming-velocity", label: "Ráfaga de ingresos en 10 minutos (≥5)", weight: 25 },
  { rule: "incoming-velocity-soft", label: "Ráfaga de transacciones en menos de 10 minutos (≥3)", weight: 15 },
  { rule: "pass-through", label: "Cuenta puente: recibe y egresa rápido con saldo neto ~0", weight: 25 },
  { rule: "retains-funds", label: "Retiene fondos en vez de pasarlos (egreso/ingreso < 0.6)", weight: 15 },
  { rule: "sudden-hub", label: "Cuenta hub: concentra ingresos desde múltiples orígenes", weight: 30 },
  { rule: "shared-external-counterparty", label: "Comparte contraparte externa con otras cuentas Bytepay", weight: 10 },
  { rule: "circular-chain", label: "Cadena circular entre billeteras Bytepay", weight: 25 },
  { rule: "closed-loop-low-counterparties", label: "Circuito cerrado: ≤2 contrapartes con volumen anómalo", weight: 15 },
  { rule: "shared-device", label: "Múltiples cuentas operan desde el mismo device_id", weight: 25 },
  { rule: "anonymous-network", label: "Actividad desde Tor, VPN o datacenter/proxy", weight: 30 },
  { rule: "impossible-travel", label: "Viaje imposible entre sesiones", weight: 25 },
  { rule: "night-massive-incoming", label: "Ingreso masivo nocturno fuera del perfil", weight: 15 },
  { rule: "profile-change-before-withdrawal", label: "Cambio de perfil seguido de intento de retiro", weight: 25 },
  { rule: "uif-20-smvm", label: "Ingreso 30d supera piso de identificación reforzada (20 SMVM)", weight: 30 },
  { rule: "domain-event-compensation", label: "Contexto de Riesgo recomienda comando compensatorio", weight: 5 }
];

export function catalogLabelForRule(rule: string): string {
  return SIGNAL_CATALOG.find((entry) => entry.rule === rule)?.label ?? rule;
}
