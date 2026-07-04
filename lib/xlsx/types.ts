export type RawRow = Record<string, unknown>;

export type ParsedAccount = {
  accountId: string;
  titular: string;
  categoriaDeclarada: string | null;
  fechaAlta: Date | null;
  diasAntiguedad: number | null;
  ingresoDeclaradoMensual: number;
  montoIngresado30d: number;
  montoEgresado30d: number;
  contrapartesDistintas30d: number;
  saldoNeto30d: number;
  montoIngresadoBaseline60d: number;
  montoEgresadoBaseline60d: number;
  contrapartesDistintasBaseline60d: number;
  ratioIngresoDeclarado: number;
  ratioEgresoIngreso: number;
  ratioMontoVsBase: number;
  ratioContrapartesVsBase: number;
  maxTransacciones10min: number;
  nTransaccionesCercaUmbral30d: number;
  alertaSistemaActual: boolean;
  sospechaCuentaMula: boolean;
  falsoPositivoSistemaActual: boolean;
  falsoNegativoSistemaActual: boolean;
  tipoMula: string | null;
};

export type ParsedTransaction = {
  transactionId: string;
  accountId: string;
  fechaHora: Date;
  tipo: string;
  monto: number;
  contraparte: string;
  canal: string;
};

export type ParsedSession = {
  sessionId: string;
  accountId: string;
  fechaHora: Date;
  deviceId: string;
  tipoConexion: string;
  ciudad: string | null;
  pais: string | null;
  latitud: number | null;
  longitud: number | null;
  accion: string;
};

export type ParsedProfileChange = {
  changeId: string;
  accountId: string;
  fechaHora: Date;
  campoModificado: string;
  seguidoDeIntentoRetiro1h: boolean;
};

export type ParsedWorkbook = {
  accounts: ParsedAccount[];
  transactions: ParsedTransaction[];
  sessions: ParsedSession[];
  profileChanges: ParsedProfileChange[];
  dictionary: RawRow[];
};
