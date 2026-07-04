"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMasking } from "@/components/MaskingProvider";
import { maskName } from "@/lib/masking";

export type DashboardCase = {
  id: string;
  accountId: string;
  status: string;
  decision: string;
  assignee: string | null;
  riskScore: number;
  detectedTypes: string[];
  suggestedActions: string[];
  createdAt: string;
  account: {
    titular: string;
    categoriaDeclarada: string | null;
    montoIngresado30d: number;
    montoEgresado30d: number;
    ratioIngresoDeclarado: number;
    ratioMontoVsBase: number;
    tipoMula: string | null;
    ebrSegmentLabel?: string;
    needsReprofile?: boolean;
  } | null;
  _count: {
    alerts: number;
    events: number;
  };
};

type DashboardProps = {
  dataset: {
    id: string;
    label: string;
    accountCount: number;
    transactionCount: number;
    sessionCount: number;
    profileChangeCount: number;
    createdAt: string;
  };
  cases: DashboardCase[];
};

export function Dashboard({ dataset, cases }: DashboardProps) {
  const { maskNames } = useMasking();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedTypologies, setSelectedTypologies] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const searchLower = search.toLowerCase().trim();
    return cases.filter((caseItem) => {
      const matchesFilter =
        statusFilter === "all" ||
        caseItem.status === statusFilter ||
        (statusFilter === "high" && caseItem.riskScore >= 75) ||
        (statusFilter === "medium" && caseItem.riskScore >= 50 && caseItem.riskScore < 75);
      const matchesSearch =
        !searchLower ||
        caseItem.accountId.toLowerCase().includes(searchLower) ||
        caseItem.account?.titular.toLowerCase().includes(searchLower) ||
        caseItem.detectedTypes.join(" ").toLowerCase().includes(searchLower);
      const matchesTypology =
        selectedTypologies.length === 0 ||
        caseItem.detectedTypes.some((type) => selectedTypologies.includes(type));

      return matchesFilter && matchesSearch && matchesTypology;
    });
  }, [cases, statusFilter, search, selectedTypologies]);

  const typologies = useMemo(() => {
    const counts = new Map<string, number>();
    for (const caseItem of cases) {
      for (const type of caseItem.detectedTypes.length ? caseItem.detectedTypes : ["sin_tipologia"]) {
        counts.set(type, (counts.get(type) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [cases]);

  const openCases = cases.filter((caseItem) => caseItem.status !== "CLOSED").length;
  const highRisk = cases.filter((caseItem) => caseItem.riskScore >= 75).length;
  const confirmed = cases.filter((caseItem) => caseItem.decision === "CONFIRM_ROS").length;
  const reprofile = cases.filter((caseItem) => caseItem.account?.needsReprofile).length;
  const hasActiveFilters = statusFilter !== "all" || search.trim().length > 0 || selectedTypologies.length > 0;

  function toggleTypology(type: string) {
    setSelectedTypologies((current) =>
      current.includes(type) ? current.filter((item) => item !== type) : [...current, type]
    );
  }

  function resetFilters() {
    setStatusFilter("all");
    setSearch("");
    setSelectedTypologies([]);
  }

  function displayTitular(titular: string | undefined) {
    if (!titular) return "Sin titular";
    return maskNames ? maskName(titular) : titular;
  }

  return (
    <section className="section" id="sec-detalle">
      <div className="kpi-row">
        <Kpi label="Cuentas analizadas" value={dataset.accountCount.toLocaleString("es-AR")} />
        <Kpi label="Casos accionables" value={cases.length.toLocaleString("es-AR")} accent />
        <Kpi label="Alto riesgo (score >=75)" value={highRisk.toLocaleString("es-AR")} />
        <Kpi label="ROS confirmados" value={confirmed.toLocaleString("es-AR")} />
        <Kpi label="Reperfilar DDS→DDM" value={reprofile.toLocaleString("es-AR")} />
      </div>

      <div className="section-head" style={{ marginTop: 30 }}>
        <div>
          <h2>Detalle por cuenta y explicabilidad</h2>
          <div className="mono" style={{ marginTop: 7 }}>
            Dataset: {dataset.label} · {dataset.transactionCount.toLocaleString("es-AR")} transacciones ·{" "}
            {dataset.sessionCount.toLocaleString("es-AR")} sesiones · {openCases} casos abiertos
          </div>
        </div>
        <a className="btn" href={`/api/export?datasetId=${dataset.id}`}>
          Exportar alertas xlsx
        </a>
      </div>

      <div className="grid two" style={{ marginBottom: 24 }}>
        <div className="card stack">
          <h3>Tipologías en casos abiertos</h3>
          {typologies.map(([type, count]) => (
            <button
              className={`fbtn typology-filter-row ${selectedTypologies.includes(type) ? "active" : ""}`}
              key={type}
              onClick={() => toggleTypology(type)}
              type="button"
            >
              <span style={{ width: 120, textAlign: "left" }}>{type}</span>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${Math.max(8, (count / Math.max(cases.length, 1)) * 100)}%` }}
                />
              </div>
              <span className="mono" style={{ width: 42, textAlign: "right" }}>
                {count}
              </span>
            </button>
          ))}
        </div>
        <div className="card">
          <h3>Filtros rápidos</h3>
          <div className="filter-row" style={{ marginTop: 12 }}>
            {typologies.slice(0, 6).map(([type, count]) => (
              <button
                className={`fbtn ${selectedTypologies.includes(type) ? "active" : ""}`}
                key={type}
                onClick={() => toggleTypology(type)}
                type="button"
              >
                {type} · {count}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="filter-row" id="filterRow">
          <div className="search-box">
            <input
              type="text"
              placeholder="Buscar cuenta o titular…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar cuenta o titular"
            />
          </div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Todos</option>
            <option value="OPEN">Abiertos</option>
            <option value="IN_REVIEW">En revisión</option>
            <option value="ESCALATED">Escalados</option>
            <option value="CLOSED">Cerrados</option>
            <option value="high">Score alto</option>
            <option value="medium">Score medio</option>
          </select>
          <button className="btn ghost" disabled={!hasActiveFilters} onClick={resetFilters} type="button">
            Reiniciar filtros
          </button>
        </div>

        <div className="mono" style={{ marginBottom: 14 }}>
          Mostrando {filtered.length.toLocaleString("es-AR")} de {cases.length.toLocaleString("es-AR")} casos
          {hasActiveFilters ? " con filtros activos" : ""}
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Caso</th>
                <th>Cuenta</th>
                <th>Titular</th>
                <th>Score</th>
                <th>Segmento EBR</th>
                <th>Tipologías</th>
                <th>Volumen 30d</th>
                <th>Estado</th>
                <th>Acciones sugeridas</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((caseItem) => (
                <tr key={caseItem.id}>
                  <td>
                    <Link className="mono" href={`/cases/${caseItem.id}`}>
                      {caseItem.id.slice(0, 8)}
                    </Link>
                    <div className="muted">{caseItem._count.alerts} alertas</div>
                  </td>
                  <td>
                    <strong>{caseItem.accountId}</strong>
                    <div className="muted">{caseItem.account?.categoriaDeclarada ?? "—"}</div>
                  </td>
                  <td>{displayTitular(caseItem.account?.titular)}</td>
                  <td>
                    <span className={`badge ${caseItem.riskScore >= 75 ? "high" : "medium"}`}>
                      {caseItem.riskScore}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${caseItem.account?.needsReprofile ? "medium" : "low"}`}>
                      {caseItem.account?.ebrSegmentLabel ?? "DDS"}
                    </span>
                  </td>
                  <td>
                    {caseItem.detectedTypes.map((type) => (
                      <span className="badge type" key={type}>
                        {type}
                      </span>
                    ))}
                  </td>
                  <td>
                    <div>{money(caseItem.account?.montoIngresado30d ?? 0)} in</div>
                    <div className="muted">{money(caseItem.account?.montoEgresado30d ?? 0)} out</div>
                  </td>
                  <td>
                    <span className={`badge ${caseItem.status.toLowerCase()}`}>{caseItem.status}</span>
                    <div className="muted">{caseItem.assignee ?? "Sin asignar"}</div>
                  </td>
                  <td className="muted">{caseItem.suggestedActions.join(", ")}</td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted">
                    No hay casos para el filtro actual.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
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

function money(value: number) {
  return value.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  });
}
