"use client";

import { useEffect, useMemo, useState } from "react";
import { catalogLabelForRule, SIGNAL_CATALOG } from "@/lib/detection/signalCatalog";
import { useMasking } from "@/components/MaskingProvider";
import { maskName } from "@/lib/masking";

type AccountSignal = {
  rule: string;
  weight: number;
  detectedType?: string;
  severity?: string;
};

type ExplorerAccount = {
  accountId: string;
  titular: string;
  riskScore: number;
  signals: AccountSignal[];
  sospechaCuentaMula: boolean;
  tipoMula: string | null;
  ebrSegmentLabel: string;
  needsReprofile: boolean;
};

type ScoreExplorerProps = {
  datasetId: string;
  datasetLabel: string;
};

function hashY(id: string): number {
  let total = 0;
  for (let i = 0; i < id.length; i += 1) total = (total * 31 + id.charCodeAt(i)) % 997;
  return total / 997;
}

function computeScore(signals: AccountSignal[], activeRules: Set<string>): number {
  return Math.min(
    100,
    signals.filter((signal) => activeRules.has(signal.rule)).reduce((sum, signal) => sum + signal.weight, 0)
  );
}

function classifyLevel(score: number, threshold: number): "alto" | "medio" | "normal" {
  if (score >= threshold) return "alto";
  if (score >= Math.max(0, threshold - 20)) return "medio";
  return "normal";
}

export function ScoreExplorer({ datasetId, datasetLabel }: ScoreExplorerProps) {
  const { maskNames } = useMasking();
  const [accounts, setAccounts] = useState<ExplorerAccount[]>([]);
  const [threshold, setThreshold] = useState(50);
  const [activeRules, setActiveRules] = useState<Set<string>>(new Set(SIGNAL_CATALOG.map((entry) => entry.rule)));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/accounts?datasetId=${datasetId}`)
      .then((res) => res.json())
      .then((data) => {
        const rows = (data.accounts ?? []) as ExplorerAccount[];
        setAccounts(rows);
        const rulesInData = new Set<string>();
        for (const account of rows) {
          for (const signal of account.signals ?? []) {
            rulesInData.add(signal.rule);
          }
        }
        if (rulesInData.size > 0) {
          setActiveRules(rulesInData);
        }
      })
      .finally(() => setLoading(false));
  }, [datasetId]);

  const scored = useMemo(() => {
    return accounts.map((account) => {
      const score = computeScore(account.signals ?? [], activeRules);
      const level = classifyLevel(score, threshold);
      const tipo =
        account.tipoMula ||
        (account.signals ?? []).find((signal) => activeRules.has(signal.rule) && signal.detectedType)?.detectedType ||
        null;
      return { ...account, score, level, tipo };
    });
  }, [accounts, activeRules, threshold]);

  const metrics = useMemo(() => {
    const alerted = scored.filter((row) => row.level === "alto");
    const tp = alerted.filter((row) => row.sospechaCuentaMula).length;
    const fp = alerted.length - tp;
    const totalMula = scored.filter((row) => row.sospechaCuentaMula).length;
    const fn = totalMula - tp;
    const prec = alerted.length ? (tp / alerted.length) * 100 : 0;
    const rec = totalMula ? (tp / totalMula) * 100 : 0;
    return { tp, fp, fn, prec, rec, alerted: alerted.length };
  }, [scored]);

  const typologies = useMemo(() => {
    const groups = new Map<string, { count: number; sum: number }>();
    for (const row of scored.filter((item) => item.level === "alto" && item.tipo)) {
      const key = row.tipo as string;
      const current = groups.get(key) ?? { count: 0, sum: 0 };
      current.count += 1;
      current.sum += row.score;
      groups.set(key, current);
    }
    return [...groups.entries()]
      .map(([name, value]) => ({ name, count: value.count, avg: value.sum / value.count }))
      .sort((a, b) => b.avg - a.avg);
  }, [scored]);

  const reprofileCount = scored.filter((row) => row.needsReprofile).length;
  const reprofileNoFraud = scored.filter((row) => row.needsReprofile && row.level !== "alto").length;

  const width = 640;
  const height = 260;
  const pad = 34;

  function toggleRule(rule: string) {
    setActiveRules((current) => {
      const next = new Set(current);
      if (next.has(rule)) next.delete(rule);
      else next.add(rule);
      return next;
    });
  }

  const availableRules = useMemo(() => {
    const rules = new Set<string>();
    for (const account of accounts) {
      for (const signal of account.signals ?? []) {
        rules.add(signal.rule);
      }
    }
    return SIGNAL_CATALOG.filter((entry) => rules.has(entry.rule));
  }, [accounts]);

  if (loading) {
    return <div className="loading">Cargando mapa de riesgo…</div>;
  }

  return (
    <>
      <div className="kpi-row" style={{ marginBottom: 20 }}>
        <div className="kpi">
          <div className="num">{metrics.alerted}</div>
          <div className="lbl">Alertas (score ≥ umbral)</div>
        </div>
        <div className="kpi">
          <div className="num accent">{metrics.prec.toFixed(0)}%</div>
          <div className="lbl">Precisión vs. ground truth</div>
        </div>
        <div className="kpi">
          <div className="num">{metrics.rec.toFixed(0)}%</div>
          <div className="lbl">Recall vs. ground truth</div>
        </div>
        <div className="kpi">
          <div className="num">{reprofileCount}</div>
          <div className="lbl">Requieren reperfilar DDS→DDM</div>
          <div className="delta warn">{reprofileNoFraud} sin alerta de fraude</div>
        </div>
        <div className="kpi">
          <div className="num accent">{typologies.length}</div>
          <div className="lbl">Tipologías distintas</div>
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Distribución del score">
            <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} stroke="#243250" />
            {[0, 25, 50, 75, 100].map((tick) => {
              const x = pad + (tick / 100) * (width - pad * 2);
              return (
                <g key={tick}>
                  <line x1={x} x2={x} y1={pad} y2={height - pad} stroke="#243250" strokeDasharray="3 5" />
                  <text x={x} y={height - 10} fill="#8B96AC" fontSize="11" textAnchor="middle">
                    {tick}
                  </text>
                </g>
              );
            })}
            <line
              x1={pad + (threshold / 100) * (width - pad * 2)}
              x2={pad + (threshold / 100) * (width - pad * 2)}
              y1={pad}
              y2={height - pad}
              stroke="#D9B26A"
              strokeWidth={2}
            />
            {scored.map((row) => {
              const cx = pad + (row.score / 100) * (width - pad * 2);
              const cy = pad + hashY(row.accountId) * (height - pad * 2);
              const color = row.sospechaCuentaMula ? "#F0654B" : "#3FD6A0";
              const r = row.sospechaCuentaMula ? 3.4 : 2.6;
              const label = maskNames ? maskName(row.titular) : row.titular;
              return (
                <circle cx={cx} cy={cy} fill={color} key={row.accountId} opacity={row.sospechaCuentaMula ? 0.9 : 0.45} r={r}>
                  <title>
                    {row.accountId} · {label} · score {row.score}
                  </title>
                </circle>
              );
            })}
          </svg>
          <div className="chart-caption">
            <span>
              <span className="dot" style={{ background: "var(--safe)" }} /> Cuenta normal
            </span>
            <span>
              <span className="dot" style={{ background: "var(--risk)" }} /> Mula confirmada (dato histórico)
            </span>
            <span>
              <span className="dot" style={{ background: "var(--gold)" }} /> Umbral de alerta
            </span>
          </div>

          <div className="section-head" style={{ marginTop: 26, marginBottom: 10 }}>
            <h2 style={{ fontSize: 16 }}>Tipologías detectadas</h2>
          </div>
          <div className="typo-list">
            {typologies.map((typology) => (
              <div className="typo-row" key={typology.name}>
                <span className="name">{typology.name}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.min(100, typology.avg)}%` }} />
                </div>
                <span className="n">
                  {typology.count} · avg {typology.avg.toFixed(0)}
                </span>
              </div>
            ))}
            {typologies.length === 0 ? <div className="muted">Sin tipologías sobre el umbral actual.</div> : null}
          </div>
        </div>

        <div className="card">
          <div className="ctrl-group">
            <div className="ctrl-label">
              Umbral de alerta (score) <b>{threshold}</b>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
          </div>

          <div className="ctrl-label" style={{ marginBottom: 6 }}>
            Señales activas en el modelo
          </div>
          <div className="signals">
            {availableRules.map((entry) => (
              <label className="sig-row" key={entry.rule}>
                <input
                  type="checkbox"
                  checked={activeRules.has(entry.rule)}
                  onChange={() => toggleRule(entry.rule)}
                />
                <span>
                  <b>{entry.weight}</b> · {catalogLabelForRule(entry.rule)}
                </span>
              </label>
            ))}
            {availableRules.length === 0 ? (
              <div className="muted">No hay señales persistidas para este dataset.</div>
            ) : null}
          </div>

          <div className="metrics">
            <div className="metric good">
              <div className="v">{metrics.prec.toFixed(1)}%</div>
              <div className="k">Precisión</div>
            </div>
            <div className="metric good">
              <div className="v">{metrics.rec.toFixed(1)}%</div>
              <div className="k">Recall</div>
            </div>
            <div className="metric bad">
              <div className="v">{metrics.fp}</div>
              <div className="k">Falsos positivos</div>
            </div>
            <div className="metric bad">
              <div className="v">{metrics.fn}</div>
              <div className="k">Falsos negativos</div>
            </div>
          </div>

          <div className="shared-note" style={{ marginTop: 16 }}>
            Vista: <b>{datasetLabel}</b>. Los toggles recalculan el score en el cliente usando los pesos
            persistidos por cuenta; no modifican el motor de ingesta.
          </div>
        </div>
      </div>
    </>
  );
}
