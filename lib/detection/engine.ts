import type { AlertSeverity } from "@/generated/prisma/enums";
import type { ParsedAccount, ParsedWorkbook } from "@/lib/xlsx/types";
import type { CaseDraft, DetectionOutput, DetectionSignal, FraudCategory } from "./types";

const TEN_MINUTES_MS = 10 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const REPORTING_LIMIT = 10_000;
const NEAR_LIMIT_FLOOR = 9_500;
const SMVM = 372_400;
const CASE_THRESHOLD = 50;

export function detectFraud(workbook: ParsedWorkbook): DetectionOutput {
  const accountById = new Map(workbook.accounts.map((account) => [account.accountId, account]));
  const transactionsByAccount = groupBy(workbook.transactions, (transaction) => transaction.accountId);
  const sessionsByAccount = groupBy(workbook.sessions, (session) => session.accountId);
  const changesByAccount = groupBy(workbook.profileChanges, (change) => change.accountId);
  const sharedCounterparties = findSharedExternalCounterparties(workbook.transactions);
  const deviceAccounts = findSharedDevices(workbook.sessions);
  const circularAccounts = findCircularAccounts(workbook.transactions);

  const signals: DetectionSignal[] = [];

  for (const account of workbook.accounts) {
    const accountSignals: DetectionSignal[] = [];
    const transactions = transactionsByAccount.get(account.accountId) ?? [];
    const sessions = sessionsByAccount.get(account.accountId) ?? [];
    const changes = changesByAccount.get(account.accountId) ?? [];

    accountSignals.push(...baseProfileSignals(account));
    accountSignals.push(...velocityAndStructuringSignals(account, transactions));
    accountSignals.push(...passThroughSignals(account, transactions));
    accountSignals.push(...graphSignals(account, transactions, sharedCounterparties, circularAccounts, accountById));
    accountSignals.push(...deviceSignals(account, sessions, deviceAccounts));
    accountSignals.push(...behaviorSignals(account, transactions, changes));
    accountSignals.push(...architectureSignals(accountSignals));

    signals.push(...accountSignals);
  }

  const signalsByAccount = groupBy(signals, (signal) => signal.accountId);
  const accountScores = new Map<string, number>();
  const cases: CaseDraft[] = [];

  for (const account of workbook.accounts) {
    const accountSignals = signalsByAccount.get(account.accountId) ?? [];
    const riskScore = Math.min(100, accountSignals.reduce((sum, signal) => sum + signal.weight, 0));
    accountScores.set(account.accountId, riskScore);

    if (riskScore >= CASE_THRESHOLD || accountSignals.some((signal) => signal.severity === "HIGH")) {
      const detectedTypes = unique([
        account.tipoMula,
        ...accountSignals.map((signal) => signal.detectedType).filter(Boolean)
      ]);
      const suggestedActions = unique(accountSignals.flatMap((signal) => signal.suggestedActions ?? []));
      cases.push({
        account,
        riskScore,
        detectedTypes,
        suggestedActions: suggestedActions.length > 0 ? suggestedActions : ["HoldTransaction"],
        signals: accountSignals
      });
    }
  }

  return { cases, signals, accountScores };
}

function baseProfileSignals(account: ParsedAccount): DetectionSignal[] {
  const signals: DetectionSignal[] = [];

  if (account.ratioIngresoDeclarado > 3) {
    signals.push(signal(account, "behavior_anomaly", "declared-income-ratio", 25, "Ingreso 30d > 3x lo declarado", {
      ratioIngresoDeclarado: round(account.ratioIngresoDeclarado),
      ingresoDeclaradoMensual: account.ingresoDeclaradoMensual,
      montoIngresado30d: account.montoIngresado30d
    }, "sofisticada"));
  }

  if (account.contrapartesDistintas30d > 12) {
    signals.push(signal(account, "transaction_graph", "many-counterparties", 20, "Contrapartes distintas > 12", {
      contrapartesDistintas30d: account.contrapartesDistintas30d
    }, "hub"));
  }

  if (account.ratioContrapartesVsBase > 3) {
    signals.push(signal(account, "transaction_graph", "counterparty-expansion", 20, "Expansion subita de contrapartes vs baseline (>3x)", {
      ratioContrapartesVsBase: round(account.ratioContrapartesVsBase),
      contrapartesDistintas30d: account.contrapartesDistintas30d,
      contrapartesDistintasBaseline60d: account.contrapartesDistintasBaseline60d
    }, "hub"));
  }

  if (account.ratioMontoVsBase > 5) {
    signals.push(signal(account, "behavior_anomaly", "volume-vs-baseline", 15, "Salto de volumen vs baseline (>5x)", {
      ratioMontoVsBase: round(account.ratioMontoVsBase),
      montoIngresado30d: account.montoIngresado30d,
      montoIngresadoBaseline60d: account.montoIngresadoBaseline60d
    }, "sofisticada"));
  }

  if (account.montoIngresado30d >= 20 * SMVM) {
    signals.push(signal(account, "velocity_structuring", "uif-20-smvm", 30, "Ingreso 30d supera piso de identificacion reforzada de 20 SMVM", {
      montoIngresado30d: account.montoIngresado30d,
      threshold: 20 * SMVM
    }, "sofisticada", ["FreezeAccount", "Escalar a Compliance"]));
  }

  return signals;
}

function velocityAndStructuringSignals(
  account: ParsedAccount,
  transactions: ParsedWorkbook["transactions"]
): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  const incoming = transactions
    .filter((transaction) => transaction.tipo === "ingreso")
    .sort((a, b) => a.fechaHora.getTime() - b.fechaHora.getTime());
  const burst = maxWindow(incoming.map((transaction) => transaction.fechaHora), TEN_MINUTES_MS);
  const nearLimit = transactions.filter(
    (transaction) => transaction.monto >= NEAR_LIMIT_FLOOR && transaction.monto < REPORTING_LIMIT
  );

  if (burst >= 5 || account.maxTransacciones10min >= 5) {
    signals.push(signal(account, "velocity_structuring", "incoming-velocity", 25, "Cinco o mas ingresos en una ventana de 10 minutos", {
      maxIncoming10min: Math.max(burst, account.maxTransacciones10min),
      windowMinutes: 10
    }, "structuring", ["HoldTransaction"]));
  } else if (account.maxTransacciones10min >= 3) {
    signals.push(signal(account, "velocity_structuring", "incoming-velocity-soft", 15, "Rafaga de transacciones en menos de 10 minutos", {
      maxTransacciones10min: account.maxTransacciones10min
    }, "structuring"));
  }

  if (nearLimit.length >= 3 || account.nTransaccionesCercaUmbral30d >= 3) {
    signals.push(signal(account, "velocity_structuring", "near-reporting-limit", 20, "Fraccionamiento cerca del umbral de reporte", {
      countNearLimit: Math.max(nearLimit.length, account.nTransaccionesCercaUmbral30d),
      sampleTransactionIds: nearLimit.slice(0, 5).map((transaction) => transaction.transactionId),
      range: `${NEAR_LIMIT_FLOOR}-${REPORTING_LIMIT - 1}`
    }, "structuring", ["HoldTransaction"]));
  }

  return signals;
}

function passThroughSignals(account: ParsedAccount, transactions: ParsedWorkbook["transactions"]): DetectionSignal[] {
  const lowNetBalanceRatio = Math.abs(account.saldoNeto30d) / Math.max(account.montoIngresado30d, 1);
  const outgoingAfterIncoming = findFastPassThrough(transactions);
  const isBridgeAccount =
    account.montoIngresado30d > 0 &&
    account.ratioEgresoIngreso > 0.85 &&
    lowNetBalanceRatio < 0.08;

  if (isBridgeAccount || outgoingAfterIncoming.length > 0) {
    return [
      signal(account, "velocity_structuring", "pass-through", 25, "Cuenta puente: recibe fondos y los egresa rapidamente, con saldo neto cercano a cero", {
        ratioEgresoIngreso: round(account.ratioEgresoIngreso),
        saldoNetoRatio: round(lowNetBalanceRatio),
        fastExamples: outgoingAfterIncoming.slice(0, 5)
      }, "pass_through", ["HoldTransaction", "FreezeAccount"])
    ];
  }

  if (account.ratioEgresoIngreso < 0.6 && account.ratioMontoVsBase > 3) {
    return [
      signal(account, "behavior_anomaly", "retains-funds", 15, "Retiene fondos de forma anomala frente a su baseline", {
        ratioEgresoIngreso: round(account.ratioEgresoIngreso),
        ratioMontoVsBase: round(account.ratioMontoVsBase)
      }, "sofisticada")
    ];
  }

  return [];
}

function graphSignals(
  account: ParsedAccount,
  transactions: ParsedWorkbook["transactions"],
  sharedCounterparties: Map<string, Set<string>>,
  circularAccounts: Set<string>,
  accountById: Map<string, ParsedAccount>
): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  const incomingCounterparties = unique(
    transactions.filter((transaction) => transaction.tipo === "ingreso").map((transaction) => transaction.contraparte)
  );
  const shared = transactions
    .map((transaction) => transaction.contraparte)
    .filter((counterparty) => sharedCounterparties.get(counterparty)?.size && (sharedCounterparties.get(counterparty)?.size ?? 0) >= 3);

  if (incomingCounterparties.length >= 15) {
    signals.push(signal(account, "transaction_graph", "sudden-hub", 30, "Cuenta hub: concentra ingresos desde multiples origenes sin relacion aparente", {
      incomingCounterparties: incomingCounterparties.length,
      sampleCounterparties: incomingCounterparties.slice(0, 8)
    }, "hub", ["FreezeAccount", "Escalar a Compliance"]));
  }

  if (shared.length > 0) {
    const counterparty = shared[0];
    signals.push(signal(account, "transaction_graph", "shared-external-counterparty", 10, "Comparte contraparte externa con otras cuentas Bytepay", {
      counterparty,
      relatedAccounts: [...(sharedCounterparties.get(counterparty) ?? new Set())].slice(0, 10)
    }, "hub"));
  }

  if (circularAccounts.has(account.accountId) || account.tipoMula === "circular") {
    signals.push(signal(account, "transaction_graph", "circular-chain", 25, "Cadena circular detectada entre billeteras Bytepay o cuenta etiquetada como circular en la muestra", {
      accountId: account.accountId,
      knownAccount: accountById.has(account.accountId)
    }, "circular", ["HoldTransaction", "Escalar a Compliance"]));
  }

  if (account.contrapartesDistintas30d <= 2 && account.ratioMontoVsBase > 3) {
    signals.push(signal(account, "transaction_graph", "closed-loop-low-counterparties", 15, "Circuito cerrado: pocas contrapartes con volumen anomalo", {
      contrapartesDistintas30d: account.contrapartesDistintas30d,
      ratioMontoVsBase: round(account.ratioMontoVsBase)
    }, "circular"));
  }

  return signals;
}

function deviceSignals(
  account: ParsedAccount,
  sessions: ParsedWorkbook["sessions"],
  deviceAccounts: Map<string, Set<string>>
): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  const sharedDevices = unique(
    sessions
      .filter((session) => (deviceAccounts.get(session.deviceId)?.size ?? 0) > 1)
      .map((session) => session.deviceId)
  );
  const riskyConnections = sessions.filter((session) =>
    ["vpn", "tor", "datacenter/proxy"].includes(session.tipoConexion.toLowerCase())
  );
  const impossibleTravel = findImpossibleTravel(sessions);

  if (sharedDevices.length > 0) {
    signals.push(signal(account, "device_telemetry", "shared-device", 25, "Multiples cuentas operan desde el mismo device_id", {
      sharedDevices: sharedDevices.map((deviceId) => ({
        deviceId,
        accountCount: deviceAccounts.get(deviceId)?.size ?? 0,
        relatedAccounts: [...(deviceAccounts.get(deviceId) ?? new Set())]
      }))
    }, "hub", ["MFA", "FreezeAccount"]));
  }

  if (riskyConnections.length > 0) {
    signals.push(signal(account, "device_telemetry", "anonymous-network", 30, "Actividad iniciada desde Tor, VPN o datacenter/proxy", {
      count: riskyConnections.length,
      examples: riskyConnections.slice(0, 5).map((session) => ({
        sessionId: session.sessionId,
        tipoConexion: session.tipoConexion,
        fechaHora: session.fechaHora
      }))
    }, "sofisticada", ["MFA", "HoldTransaction"]));
  }

  if (impossibleTravel.length > 0) {
    signals.push(signal(account, "device_telemetry", "impossible-travel", 25, "Viaje imposible entre sesiones por distancia y tiempo", {
      examples: impossibleTravel.slice(0, 3)
    }, "sofisticada", ["MFA", "HoldTransaction"]));
  }

  return signals;
}

function behaviorSignals(
  account: ParsedAccount,
  transactions: ParsedWorkbook["transactions"],
  changes: ParsedWorkbook["profileChanges"]
): DetectionSignal[] {
  const signals: DetectionSignal[] = [];
  const nightMassiveIncoming = transactions.filter(
    (transaction) =>
      transaction.tipo === "ingreso" &&
      transaction.fechaHora.getHours() >= 0 &&
      transaction.fechaHora.getHours() <= 4 &&
      transaction.monto > Math.max(account.ingresoDeclaradoMensual * 0.5, 100_000)
  );
  const riskyChanges = changes.filter((change) => change.seguidoDeIntentoRetiro1h);

  if (nightMassiveIncoming.length > 0) {
    signals.push(signal(account, "behavior_anomaly", "night-massive-incoming", 15, "Ingreso masivo nocturno fuera del perfil historico", {
      examples: nightMassiveIncoming.slice(0, 5).map((transaction) => ({
        transactionId: transaction.transactionId,
        fechaHora: transaction.fechaHora,
        monto: transaction.monto
      })),
      ingresoDeclaradoMensual: account.ingresoDeclaradoMensual
    }, "sofisticada"));
  }

  if (riskyChanges.length > 0) {
    signals.push(signal(account, "behavior_anomaly", "profile-change-before-withdrawal", 25, "Cambio de perfil seguido por intento de retiro dentro de 1h", {
      changes: riskyChanges.map((change) => ({
        changeId: change.changeId,
        campoModificado: change.campoModificado,
        fechaHora: change.fechaHora
      }))
    }, "sofisticada", ["MFA", "FreezeAccount"]));
  }

  return signals;
}

function architectureSignals(accountSignals: DetectionSignal[]): DetectionSignal[] {
  const hasHoldSignal = accountSignals.some((signal) =>
    signal.suggestedActions?.some((action) => ["HoldTransaction", "FreezeAccount"].includes(action))
  );

  if (!hasHoldSignal || accountSignals.length < 2) return [];

  const accountId = accountSignals[0]?.accountId;
  if (!accountId) return [];

  return [
    {
      accountId,
      category: "risk_architecture",
      rule: "domain-event-compensation",
      severity: "MEDIUM",
      weight: 5,
      reason: "El contexto de Riesgo recomienda emitir comando compensatorio asincronico",
      evidence: {
        domainEvents: ["TransactionRequested", "UserLocationChanged"],
        compensatingCommands: unique(accountSignals.flatMap((signal) => signal.suggestedActions ?? []))
      },
      suggestedActions: ["Notificar Compliance"]
    }
  ];
}

function findSharedExternalCounterparties(transactions: ParsedWorkbook["transactions"]): Map<string, Set<string>> {
  const counterpartyAccounts = new Map<string, Set<string>>();

  for (const transaction of transactions) {
    if (!transaction.contraparte.startsWith("EXT-")) continue;
    const accounts = counterpartyAccounts.get(transaction.contraparte) ?? new Set<string>();
    accounts.add(transaction.accountId);
    counterpartyAccounts.set(transaction.contraparte, accounts);
  }

  return counterpartyAccounts;
}

function findSharedDevices(sessions: ParsedWorkbook["sessions"]): Map<string, Set<string>> {
  const deviceAccounts = new Map<string, Set<string>>();

  for (const session of sessions) {
    const accounts = deviceAccounts.get(session.deviceId) ?? new Set<string>();
    accounts.add(session.accountId);
    deviceAccounts.set(session.deviceId, accounts);
  }

  return deviceAccounts;
}

function findCircularAccounts(transactions: ParsedWorkbook["transactions"]): Set<string> {
  const edges = new Map<string, Set<string>>();
  const circular = new Set<string>();

  for (const transaction of transactions) {
    if (!transaction.contraparte.startsWith("BYT-")) continue;
    const targets = edges.get(transaction.accountId) ?? new Set<string>();
    targets.add(transaction.contraparte);
    edges.set(transaction.accountId, targets);
  }

  for (const [source, targets] of edges) {
    for (const target of targets) {
      if (edges.get(target)?.has(source)) {
        circular.add(source);
        circular.add(target);
      }

      for (const secondHop of edges.get(target) ?? []) {
        if (edges.get(secondHop)?.has(source)) {
          circular.add(source);
          circular.add(target);
          circular.add(secondHop);
        }
      }
    }
  }

  return circular;
}

function findFastPassThrough(transactions: ParsedWorkbook["transactions"]): Record<string, unknown>[] {
  const sorted = [...transactions].sort((a, b) => a.fechaHora.getTime() - b.fechaHora.getTime());
  const examples: Record<string, unknown>[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const incoming = sorted[i];
    if (incoming.tipo !== "ingreso") continue;

    const outgoing = sorted.find(
      (candidate, index) =>
        index > i &&
        candidate.tipo === "egreso" &&
        candidate.fechaHora.getTime() - incoming.fechaHora.getTime() <= ONE_HOUR_MS &&
        candidate.monto >= incoming.monto * 0.7
    );

    if (outgoing) {
      examples.push({
        incomingId: incoming.transactionId,
        outgoingId: outgoing.transactionId,
        minutesBetween: Math.round((outgoing.fechaHora.getTime() - incoming.fechaHora.getTime()) / 60_000),
        incomingAmount: incoming.monto,
        outgoingAmount: outgoing.monto
      });
    }

    if (examples.length >= 5) break;
  }

  return examples;
}

function findImpossibleTravel(sessions: ParsedWorkbook["sessions"]): Record<string, unknown>[] {
  const sorted = [...sessions]
    .filter((session) => session.latitud !== null && session.longitud !== null)
    .sort((a, b) => a.fechaHora.getTime() - b.fechaHora.getTime());
  const examples: Record<string, unknown>[] = [];

  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1];
    const current = sorted[i];
    const hours = (current.fechaHora.getTime() - previous.fechaHora.getTime()) / 3_600_000;
    if (hours <= 0 || hours > 6) continue;

    const distanceKm = haversineKm(
      previous.latitud as number,
      previous.longitud as number,
      current.latitud as number,
      current.longitud as number
    );
    const speedKmh = distanceKm / hours;

    if (distanceKm > 500 && speedKmh > 900) {
      examples.push({
        from: `${previous.ciudad ?? "desconocido"}, ${previous.pais ?? ""}`.trim(),
        to: `${current.ciudad ?? "desconocido"}, ${current.pais ?? ""}`.trim(),
        minutesBetween: Math.round(hours * 60),
        distanceKm: Math.round(distanceKm),
        speedKmh: Math.round(speedKmh)
      });
    }
  }

  return examples;
}

function maxWindow(dates: Date[], windowMs: number): number {
  let left = 0;
  let max = 0;

  for (let right = 0; right < dates.length; right += 1) {
    while (dates[right].getTime() - dates[left].getTime() > windowMs) left += 1;
    max = Math.max(max, right - left + 1);
  }

  return max;
}

function signal(
  account: ParsedAccount,
  category: FraudCategory,
  rule: string,
  weight: number,
  reason: string,
  evidence: Record<string, unknown>,
  detectedType?: string,
  suggestedActions?: string[]
): DetectionSignal {
  return {
    accountId: account.accountId,
    category,
    rule,
    severity: severityForWeight(weight),
    weight,
    reason,
    evidence,
    detectedType,
    suggestedActions
  };
}

function severityForWeight(weight: number): AlertSeverity {
  if (weight >= 25) return "HIGH";
  if (weight >= 15) return "MEDIUM";
  return "LOW";
}

function groupBy<T>(items: T[], keyFn: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();

  for (const item of items) {
    const key = keyFn(item);
    const group = map.get(key) ?? [];
    group.push(item);
    map.set(key, group);
  }

  return map;
}

function unique<T>(items: Array<T | null | undefined | false>): T[] {
  return [...new Set(items.filter(Boolean) as T[])];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earthRadiusKm = 6371;
  const dLat = degreesToRadians(lat2 - lat1);
  const dLon = degreesToRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(degreesToRadians(lat1)) * Math.cos(degreesToRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function degreesToRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
