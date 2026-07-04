"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type DatasetSummary = {
  id: string;
  label: string;
  createdAt: string;
  accountCount: number;
  caseCount: number;
  alertCount: number;
};

type DatasetHistoryPanelProps = {
  currentDatasetId?: string;
};

export function DatasetHistoryPanel({ currentDatasetId }: DatasetHistoryPanelProps) {
  const router = useRouter();
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDatasets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/datasets");
      const data = await res.json();
      setDatasets(data.datasets ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDatasets();
  }, [loadDatasets]);

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este dataset y todos sus datos asociados?")) return;
    await fetch(`/api/datasets/${id}`, { method: "DELETE" });
    await loadDatasets();
    if (currentDatasetId === id) {
      router.push("/");
      router.refresh();
    } else {
      router.refresh();
    }
  }

  function handleSelect(id: string) {
    router.push(`/?datasetId=${id}`);
    router.refresh();
  }

  const maxCases = Math.max(1, ...datasets.map((dataset) => dataset.caseCount));
  const width = 640;
  const height = 220;
  const pad = 28;
  const barWidth = datasets.length ? (width - pad * 2) / datasets.length : 0;

  return (
    <div className="grid two">
      <div className="card">
        <h3>Tendencia de casos por semana</h3>
        {loading ? (
          <div className="loading">Cargando historial…</div>
        ) : datasets.length === 0 ? (
          <div className="muted">No hay datasets cargados aún.</div>
        ) : (
          <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Tendencia de casos">
            {datasets.map((dataset, index) => {
              const barHeight = (dataset.caseCount / maxCases) * (height - pad - 30);
              const x = pad + index * barWidth + barWidth * 0.15;
              const y = height - pad - barHeight;
              const isActive = dataset.id === currentDatasetId;
              return (
                <g key={dataset.id}>
                  <rect
                    x={x}
                    y={y}
                    width={Math.max(8, barWidth * 0.7)}
                    height={barHeight}
                    fill={isActive ? "var(--gold)" : "rgba(217,178,106,0.45)"}
                    rx={4}
                  />
                  <text x={x + barWidth * 0.35} y={height - 8} fill="#8B96AC" fontSize="9" textAnchor="middle">
                    S{index + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <div className="card">
        <h3>Historial de semanas</h3>
        <div className="weeks-list">
          {datasets
            .slice()
            .reverse()
            .map((dataset) => (
              <div className="week-row" key={dataset.id}>
                <div className="wl">
                  <b>{dataset.label}</b>
                  <span>
                    {dataset.accountCount.toLocaleString("es-AR")} cuentas · {dataset.caseCount} casos ·{" "}
                    {new Date(dataset.createdAt).toLocaleDateString("es-AR")}
                  </span>
                </div>
                <div className="wa">
                  <button
                    className={`fbtn ${dataset.id === currentDatasetId ? "active" : ""}`}
                    onClick={() => handleSelect(dataset.id)}
                    type="button"
                  >
                    Ver
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(dataset.id)} type="button" title="Eliminar">
                    ✕
                  </button>
                </div>
              </div>
            ))}
          {!loading && datasets.length === 0 ? (
            <div className="muted">Cargá un archivo xlsx para crear la primera semana.</div>
          ) : null}
        </div>
        <div className="shared-note" style={{ marginTop: 12 }}>
          Elegí una semana puntual para analizarla. Cada carga crea un nuevo dataset independiente.
        </div>
      </div>
    </div>
  );
}
