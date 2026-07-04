"use client";

import { useMemo, useState } from "react";
import { EvidenceViewer } from "@/components/EvidenceViewer";
import { CATEGORY_LABELS, SEVERITY_LABELS } from "@/lib/detection/evidenceLabels";

export type EvidenceAlert = {
  id: string;
  category: string;
  rule: string;
  severity: string;
  weight: number;
  reason: string;
  evidence: Record<string, unknown>;
};

type EvidencePanelProps = {
  alerts: EvidenceAlert[];
  detectedTypes: string[];
};

type FilterPill = {
  id: string;
  label: string;
  kind: "category" | "severity";
};

export function EvidencePanel({ alerts, detectedTypes }: EvidencePanelProps) {
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const pills = useMemo(() => {
    const categoryPills: FilterPill[] = [...new Set(alerts.map((alert) => alert.category))].map((category) => ({
      id: `category:${category}`,
      label: CATEGORY_LABELS[category] ?? category,
      kind: "category" as const
    }));
    const severityPills: FilterPill[] = [...new Set(alerts.map((alert) => alert.severity))].map((severity) => ({
      id: `severity:${severity}`,
      label: SEVERITY_LABELS[severity] ?? severity,
      kind: "severity" as const
    }));
    return [...categoryPills, ...severityPills];
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    if (activeFilters.length === 0) return alerts;

    const categories = activeFilters
      .filter((filter) => filter.startsWith("category:"))
      .map((filter) => filter.replace("category:", ""));
    const severities = activeFilters
      .filter((filter) => filter.startsWith("severity:"))
      .map((filter) => filter.replace("severity:", ""));

    return alerts.filter((alert) => {
      const matchesCategory = categories.length === 0 || categories.includes(alert.category);
      const matchesSeverity = severities.length === 0 || severities.includes(alert.severity);
      return matchesCategory && matchesSeverity;
    });
  }, [alerts, activeFilters]);

  function toggleFilter(filterId: string) {
    setActiveFilters((current) =>
      current.includes(filterId) ? current.filter((item) => item !== filterId) : [...current, filterId]
    );
  }

  function resetFilters() {
    setActiveFilters([]);
  }

  return (
    <div className="card stack">
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2>Evidencia por categoría</h2>
          <div className="mono" style={{ marginTop: 7 }}>
            Mostrando {filteredAlerts.length} de {alerts.length} señales
            {activeFilters.length > 0 ? " con filtros activos" : ""}
          </div>
        </div>
        <div className="row">
          {detectedTypes.map((type) => (
            <span className="badge type" key={type}>
              {type}
            </span>
          ))}
        </div>
      </div>

      <div className="filter-row">
        <button
          className={`fbtn ${activeFilters.length === 0 ? "active" : ""}`}
          onClick={resetFilters}
          type="button"
        >
          Todas
        </button>
        {pills.map((pill) => (
          <button
            className={`fbtn ${activeFilters.includes(pill.id) ? "active" : ""}`}
            key={pill.id}
            onClick={() => toggleFilter(pill.id)}
            type="button"
          >
            {pill.label}
          </button>
        ))}
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="muted">No hay evidencia para los filtros seleccionados.</div>
      ) : (
        filteredAlerts.map((alert) => (
          <div className="evidence" key={alert.id}>
            <div className="row space-between">
              <strong style={{ color: "var(--text)" }}>{alert.reason}</strong>
              <span className={`badge ${alert.severity.toLowerCase()}`}>{alert.weight} pts</span>
            </div>
            <div style={{ margin: "8px 0" }}>
              {CATEGORY_LABELS[alert.category] ?? alert.category} · regla <code>{alert.rule}</code>
            </div>
            <EvidenceViewer evidence={alert.evidence} />
          </div>
        ))
      )}
    </div>
  );
}
