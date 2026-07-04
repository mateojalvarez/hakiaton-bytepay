import * as XLSX from "xlsx";
import type {
  ParsedAccount,
  ParsedProfileChange,
  ParsedSession,
  ParsedTransaction,
  ParsedWorkbook,
  RawRow
} from "./types";

const REQUIRED_SHEETS = [
  "Cuentas",
  "Transacciones",
  "Sesiones_Dispositivo",
  "Cambios_Perfil",
  "Diccionario_Datos"
];

export function parseBytepayWorkbook(buffer: Buffer): ParsedWorkbook {
  const workbook = XLSX.read(buffer, { cellDates: true, type: "buffer" });
  const missing = REQUIRED_SHEETS.filter((name) => !workbook.Sheets[name]);

  if (missing.length > 0) {
    throw new Error(`Faltan hojas requeridas en el xlsx: ${missing.join(", ")}`);
  }

  const accounts = rows(workbook, "Cuentas").map(mapAccount).filter(isPresent);
  const transactions = rows(workbook, "Transacciones").map(mapTransaction).filter(isPresent);
  const sessions = rows(workbook, "Sesiones_Dispositivo").map(mapSession).filter(isPresent);
  const profileChanges = rows(workbook, "Cambios_Perfil").map(mapProfileChange).filter(isPresent);
  const dictionary = rows(workbook, "Diccionario_Datos");

  return {
    accounts,
    transactions,
    sessions,
    profileChanges,
    dictionary
  };
}

function rows(workbook: XLSX.WorkBook, sheetName: string): RawRow[] {
  return XLSX.utils.sheet_to_json<RawRow>(workbook.Sheets[sheetName], {
    defval: null,
    raw: true
  });
}

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function mapAccount(row: RawRow): ParsedAccount | null {
  const accountId = text(row.cuenta_id);
  if (!accountId) return null;

  const ingresoDeclaradoMensual = num(row.ingreso_declarado_mensual);
  const montoIngresado30d = num(row.monto_ingresado_30d);
  const montoEgresado30d = num(row.monto_egresado_30d);
  const montoIngresadoBaseline60d = num(row.monto_ingresado_baseline60d);
  const contrapartesDistintas30d = int(row.contrapartes_distintas_30d);
  const contrapartesDistintasBaseline60d = int(row.contrapartes_distintas_baseline60d);

  return {
    accountId,
    titular: text(row.titular) || "Sin titular",
    categoriaDeclarada: nullableText(row.categoria_declarada),
    fechaAlta: dateOrNull(row.fecha_alta),
    diasAntiguedad: intOrNull(row.dias_antiguedad),
    ingresoDeclaradoMensual,
    montoIngresado30d,
    montoEgresado30d,
    contrapartesDistintas30d,
    saldoNeto30d: hasValue(row.saldo_neto_30d) ? num(row.saldo_neto_30d) : montoIngresado30d - montoEgresado30d,
    montoIngresadoBaseline60d,
    montoEgresadoBaseline60d: num(row.monto_egresado_baseline60d),
    contrapartesDistintasBaseline60d,
    ratioIngresoDeclarado: hasValue(row.ratio_ingreso_declarado)
      ? num(row.ratio_ingreso_declarado)
      : ingresoDeclaradoMensual > 0
        ? montoIngresado30d / ingresoDeclaradoMensual
        : 0,
    ratioEgresoIngreso: hasValue(row.ratio_egreso_ingreso)
      ? num(row.ratio_egreso_ingreso)
      : montoIngresado30d > 0
        ? montoEgresado30d / montoIngresado30d
        : 0,
    ratioMontoVsBase: hasValue(row.ratio_monto_vs_base)
      ? num(row.ratio_monto_vs_base)
      : montoIngresadoBaseline60d > 0
        ? montoIngresado30d / montoIngresadoBaseline60d
        : montoIngresado30d > 0
          ? 99
          : 0,
    ratioContrapartesVsBase: hasValue(row.ratio_contrapartes_vs_base)
      ? num(row.ratio_contrapartes_vs_base)
      : contrapartesDistintasBaseline60d > 0
        ? contrapartesDistintas30d / contrapartesDistintasBaseline60d
        : contrapartesDistintas30d > 0
          ? 9
          : 0,
    maxTransacciones10min: int(row.max_transacciones_10min),
    nTransaccionesCercaUmbral30d: int(row.n_transacciones_cerca_umbral_30d),
    alertaSistemaActual: bool(row.alerta_sistema_actual),
    sospechaCuentaMula: bool(row.sospecha_cuenta_mula),
    falsoPositivoSistemaActual: bool(row.falso_positivo_sistema_actual),
    falsoNegativoSistemaActual: bool(row.falso_negativo_sistema_actual),
    tipoMula: nullableText(row.tipo_mula)
  };
}

function mapTransaction(row: RawRow): ParsedTransaction | null {
  const transactionId = text(row.transaccion_id);
  const accountId = text(row.cuenta_id);
  const fechaHora = dateOrNull(row.fecha_hora);

  if (!transactionId || !accountId || !fechaHora) return null;

  return {
    transactionId,
    accountId,
    fechaHora,
    tipo: text(row.tipo).toLowerCase(),
    monto: num(row.monto),
    contraparte: text(row.contraparte),
    canal: text(row.canal)
  };
}

function mapSession(row: RawRow): ParsedSession | null {
  const sessionId = text(row.sesion_id);
  const accountId = text(row.cuenta_id);
  const fechaHora = dateOrNull(row.fecha_hora);
  const deviceId = text(row.device_id);

  if (!sessionId || !accountId || !fechaHora || !deviceId) return null;

  return {
    sessionId,
    accountId,
    fechaHora,
    deviceId,
    tipoConexion: text(row.tipo_conexion) || "Desconocida",
    ciudad: nullableText(row.ciudad),
    pais: nullableText(row.pais),
    latitud: numberOrNull(row.latitud),
    longitud: numberOrNull(row.longitud),
    accion: text(row.accion) || "actividad"
  };
}

function mapProfileChange(row: RawRow): ParsedProfileChange | null {
  const changeId = text(row.cambio_id);
  const accountId = text(row.cuenta_id);
  const fechaHora = dateOrNull(row.fecha_hora);

  if (!changeId || !accountId || !fechaHora) return null;

  return {
    changeId,
    accountId,
    fechaHora,
    campoModificado: text(row.campo_modificado),
    seguidoDeIntentoRetiro1h: bool(row.seguido_de_intento_retiro_1h)
  };
}

function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== "";
}

function text(value: unknown): string {
  return hasValue(value) ? String(value).trim() : "";
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText.length > 0 ? valueText : null;
}

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function numberOrNull(value: unknown): number | null {
  if (!hasValue(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function int(value: unknown): number {
  return Math.trunc(num(value));
}

function intOrNull(value: unknown): number | null {
  if (!hasValue(value)) return null;
  return int(value);
}

function bool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  const normalized = text(value).toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "si" || normalized === "sí";
}

function dateOrNull(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H, parsed.M, Math.floor(parsed.S)));
  }
  const raw = text(value);
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
