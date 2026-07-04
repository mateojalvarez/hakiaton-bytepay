import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseControls } from "@/components/CaseControls";
import { EvidencePanel } from "@/components/EvidencePanel";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CaseDetailPage({ params }: PageProps) {
  const { id } = await params;
  const caseItem = await prisma.case.findUnique({
    where: { id },
    include: {
      alerts: { orderBy: [{ severity: "desc" }, { weight: "desc" }] },
      events: { orderBy: { createdAt: "desc" } },
      dataset: true
    }
  });

  if (!caseItem) notFound();

  const [account, transactions, sessions, profileChanges] = await Promise.all([
    prisma.account.findUnique({
      where: {
        datasetId_accountId: {
          datasetId: caseItem.datasetId,
          accountId: caseItem.accountId
        }
      }
    }),
    prisma.transaction.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" },
      take: 40
    }),
    prisma.session.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" },
      take: 20
    }),
    prisma.profileChange.findMany({
      where: { datasetId: caseItem.datasetId, accountId: caseItem.accountId },
      orderBy: { fechaHora: "desc" }
    })
  ]);

  const counterparties = summarizeCounterparties(transactions);

  return (
    <main className="wrap">
      <header className="hero">
        <div className="eyebrow">Caso de revisión</div>
        <div className="row space-between">
          <div>
            <h1>{caseItem.accountId}</h1>
            <p className="sub">
              {account?.titular ?? "Sin titular"} · Dataset {caseItem.dataset.label} ·{" "}
              {caseItem.alerts.length} señales explicables
            </p>
          </div>
          <Link className="btn ghost" href="/">
            Volver al dashboard
          </Link>
        </div>
      </header>

      <section className="section">
        <div className="kpi-row">
          <Kpi label="Score de riesgo" value={caseItem.riskScore.toString()} accent />
          <Kpi label="Estado" value={caseItem.status} />
          <Kpi label="Decisión" value={caseItem.decision} />
          <Kpi label="Agente" value={caseItem.assignee ?? "Sin asignar"} />
        </div>
      </section>

      <section className="section grid two">
        <div className="stack">
          <EvidencePanel
            alerts={caseItem.alerts.map((alert) => ({
              id: alert.id,
              category: alert.category,
              rule: alert.rule,
              severity: alert.severity,
              weight: alert.weight,
              reason: alert.reason,
              evidence: alert.evidence as Record<string, unknown>
            }))}
            detectedTypes={caseItem.detectedTypes}
          />

          <div className="card stack">
            <h2>Mapa transaccional</h2>
            <div className="graph-box">
              <div className="graph-node">
                <div className="mono">Nodo central</div>
                <strong>{caseItem.accountId}</strong>
                <div className="muted">{account?.categoriaDeclarada ?? "Sin categoría"}</div>
              </div>
              {counterparties.map((counterparty) => (
                <div className="graph-node" key={counterparty.id}>
                  <div className="mono">{counterparty.id}</div>
                  <strong>{money(counterparty.volume)}</strong>
                  <div className="muted">
                    {counterparty.count} txns · {counterparty.direction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack">
          <CaseControls
            caseId={caseItem.id}
            currentAssignee={caseItem.assignee}
            currentDecision={caseItem.decision}
            currentStatus={caseItem.status}
            suggestedActions={caseItem.suggestedActions}
          />

          <div className="card stack">
            <h3>Perfil de la cuenta</h3>
            <Metric label="Ingreso declarado" value={money(account?.ingresoDeclaradoMensual ?? 0)} />
            <Metric label="Ingresado 30d" value={money(account?.montoIngresado30d ?? 0)} />
            <Metric label="Egresado 30d" value={money(account?.montoEgresado30d ?? 0)} />
            <Metric label="Ratio ingreso declarado" value={(account?.ratioIngresoDeclarado ?? 0).toFixed(2)} />
            <Metric label="Ratio monto vs baseline" value={(account?.ratioMontoVsBase ?? 0).toFixed(2)} />
          </div>

          <div className="card stack">
            <h3>Timeline</h3>
            <div className="timeline">
              {caseItem.events.map((event) => (
                <div className="timeline-item" key={event.id}>
                  <strong>{event.message}</strong>
                  <div className="mono">
                    {event.author} · {event.createdAt.toLocaleString("es-AR")}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section grid two">
        <RecentTable
          rows={transactions.map((transaction) => ({
            id: transaction.transactionId,
            date: transaction.fechaHora.toLocaleString("es-AR"),
            detail: `${transaction.tipo} · ${transaction.contraparte}`,
            amount: money(transaction.monto)
          }))}
          title="Transacciones recientes"
        />
        <RecentTable
          rows={[
            ...sessions.map((session) => ({
              id: session.sessionId,
              date: session.fechaHora.toLocaleString("es-AR"),
              detail: `${session.tipoConexion} · ${session.ciudad ?? "s/c"} ${session.pais ?? ""}`,
              amount: session.deviceId
            })),
            ...profileChanges.map((change) => ({
              id: change.changeId,
              date: change.fechaHora.toLocaleString("es-AR"),
              detail: `Cambio ${change.campoModificado}`,
              amount: change.seguidoDeIntentoRetiro1h ? "retiro <=1h" : "sin retiro"
            }))
          ]}
          title="Sesiones y perfil"
        />
      </section>
    </main>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="kpi">
      <div className={`num ${accent ? "accent" : ""}`}>{value}</div>
      <div className="lbl">{label}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="row space-between">
      <span className="muted">{label}</span>
      <span className="mono">{value}</span>
    </div>
  );
}

function RecentTable({ title, rows }: { title: string; rows: Array<{ id: string; date: string; detail: string; amount: string }> }) {
  return (
    <div className="card">
      <h3 style={{ marginBottom: 12 }}>{title}</h3>
      <div className="table-scroll" style={{ maxHeight: 360 }}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Fecha</th>
              <th>Detalle</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="mono">{row.id}</td>
                <td className="muted">{row.date}</td>
                <td>{row.detail}</td>
                <td className="mono">{row.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function summarizeCounterparties(
  transactions: Array<{ contraparte: string; monto: number; tipo: string }>
): Array<{ id: string; volume: number; count: number; direction: string }> {
  const map = new Map<string, { id: string; volume: number; count: number; ingresos: number; egresos: number }>();

  for (const transaction of transactions) {
    const item = map.get(transaction.contraparte) ?? {
      id: transaction.contraparte,
      volume: 0,
      count: 0,
      ingresos: 0,
      egresos: 0
    };
    item.volume += transaction.monto;
    item.count += 1;
    if (transaction.tipo === "ingreso") item.ingresos += 1;
    if (transaction.tipo === "egreso") item.egresos += 1;
    map.set(transaction.contraparte, item);
  }

  return [...map.values()]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      volume: item.volume,
      count: item.count,
      direction: item.ingresos >= item.egresos ? "ingresos" : "egresos"
    }));
}

function money(value: number) {
  return value.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  });
}
