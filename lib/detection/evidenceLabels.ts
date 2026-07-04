export type EvidenceFormat =
  | "money"
  | "ratio"
  | "integer"
  | "text"
  | "date"
  | "boolean"
  | "chips"
  | "table";

export type FieldMeta = {
  label: string;
  format: EvidenceFormat;
  tableColumns?: string[];
};

export const CATEGORY_LABELS: Record<string, string> = {
  velocity_structuring: "Velocity / Estructuración",
  transaction_graph: "Grafo transaccional",
  device_telemetry: "Dispositivo / Telemetría",
  behavior_anomaly: "Anomalía de comportamiento",
  risk_architecture: "Arquitectura de riesgo"
};

export const SEVERITY_LABELS: Record<string, string> = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja"
};

export const FIELD_LABELS: Record<string, FieldMeta> = {
  ratioIngresoDeclarado: { label: "Ratio ingreso vs declarado", format: "ratio" },
  ingresoDeclaradoMensual: { label: "Ingreso declarado mensual", format: "money" },
  montoIngresado30d: { label: "Ingresado 30d", format: "money" },
  montoEgresado30d: { label: "Egresado 30d", format: "money" },
  montoIngresadoBaseline60d: { label: "Baseline ingresos 60d", format: "money" },
  contrapartesDistintas30d: { label: "Contrapartes distintas 30d", format: "integer" },
  contrapartesDistintasBaseline60d: { label: "Contrapartes baseline 60d", format: "integer" },
  ratioContrapartesVsBase: { label: "Ratio contrapartes vs baseline", format: "ratio" },
  ratioMontoVsBase: { label: "Ratio monto vs baseline", format: "ratio" },
  ratioEgresoIngreso: { label: "Ratio egreso / ingreso", format: "ratio" },
  saldoNetoRatio: { label: "Saldo neto / ingreso", format: "ratio" },
  threshold: { label: "Umbral regulatorio", format: "money" },
  maxIncoming10min: { label: "Máx. ingresos en 10 min", format: "integer" },
  maxTransacciones10min: { label: "Máx. transacciones en 10 min", format: "integer" },
  windowMinutes: { label: "Ventana (minutos)", format: "integer" },
  countNearLimit: { label: "Operaciones cerca del umbral", format: "integer" },
  range: { label: "Rango de montos", format: "text" },
  sampleTransactionIds: { label: "Transacciones de ejemplo", format: "chips" },
  incomingCounterparties: { label: "Contrapartes entrantes", format: "integer" },
  sampleCounterparties: { label: "Contrapartes de ejemplo", format: "chips" },
  counterparty: { label: "Contraparte compartida", format: "text" },
  relatedAccounts: { label: "Cuentas relacionadas", format: "chips" },
  accountId: { label: "Cuenta", format: "text" },
  knownAccount: { label: "Cuenta conocida en muestra", format: "boolean" },
  count: { label: "Cantidad", format: "integer" },
  sharedDevices: {
    label: "Dispositivos compartidos",
    format: "table",
    tableColumns: ["deviceId", "accountCount", "relatedAccounts"]
  },
  deviceId: { label: "Device ID", format: "text" },
  accountCount: { label: "Cuentas en dispositivo", format: "integer" },
  examples: {
    label: "Ejemplos detectados",
    format: "table",
    tableColumns: ["sessionId", "tipoConexion", "fechaHora", "from", "to", "minutesBetween", "distanceKm", "speedKmh", "transactionId", "monto"]
  },
  fastExamples: {
    label: "Pass-through detectado",
    format: "table",
    tableColumns: ["incomingId", "outgoingId", "minutesBetween", "incomingAmount", "outgoingAmount"]
  },
  changes: {
    label: "Cambios de perfil",
    format: "table",
    tableColumns: ["changeId", "campoModificado", "fechaHora"]
  },
  sessionId: { label: "Sesión", format: "text" },
  tipoConexion: { label: "Tipo de conexión", format: "text" },
  fechaHora: { label: "Fecha y hora", format: "date" },
  from: { label: "Origen", format: "text" },
  to: { label: "Destino", format: "text" },
  minutesBetween: { label: "Minutos entre eventos", format: "integer" },
  distanceKm: { label: "Distancia (km)", format: "integer" },
  speedKmh: { label: "Velocidad (km/h)", format: "integer" },
  transactionId: { label: "Transacción", format: "text" },
  incomingId: { label: "Ingreso", format: "text" },
  outgoingId: { label: "Egreso", format: "text" },
  incomingAmount: { label: "Monto ingreso", format: "money" },
  outgoingAmount: { label: "Monto egreso", format: "money" },
  monto: { label: "Monto", format: "money" },
  changeId: { label: "Cambio", format: "text" },
  campoModificado: { label: "Campo modificado", format: "text" },
  domainEvents: { label: "Eventos de dominio", format: "chips" },
  compensatingCommands: { label: "Comandos compensatorios", format: "chips" }
};

export function humanizeKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
}

export function getFieldMeta(key: string): FieldMeta {
  return FIELD_LABELS[key] ?? { label: humanizeKey(key), format: "text" };
}

export function formatMoney(value: number): string {
  return value.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  });
}

export function formatEvidenceValue(key: string, value: unknown): string {
  const meta = getFieldMeta(key);

  if (value === null || value === undefined) return "—";

  switch (meta.format) {
    case "money":
      return formatMoney(Number(value));
    case "ratio":
      return `${Number(value).toFixed(2)}×`;
    case "integer":
      return Number(value).toLocaleString("es-AR");
    case "boolean":
      return value ? "Sí" : "No";
    case "date": {
      const date = value instanceof Date ? value : new Date(String(value));
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("es-AR");
    }
    default:
      return String(value);
  }
}
