"use client";

import { useCallback, useEffect, useState } from "react";

type NormEntry = {
  id: string;
  norma: string;
  resultado: "OK" | "WARN" | "PENDING";
  link: string | null;
  createdAt: string;
};

const RESULT_LABELS: Record<NormEntry["resultado"], string> = {
  OK: "Sin cambios",
  WARN: "Cambio detectado",
  PENDING: "Pendiente"
};

export function NormativaLogPanel() {
  const [entries, setEntries] = useState<NormEntry[]>([]);
  const [norma, setNorma] = useState("");
  const [resultado, setResultado] = useState<NormEntry["resultado"]>("OK");
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);

  const loadEntries = useCallback(async () => {
    const res = await fetch("/api/normativa");
    const data = await res.json();
    setEntries(data.entries ?? []);
  }, []);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!norma.trim()) return;

    setLoading(true);
    try {
      await fetch("/api/normativa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ norma: norma.trim(), resultado, link: link.trim() || undefined })
      });
      setNorma("");
      setLink("");
      setResultado("OK");
      await loadEntries();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="norm-links">
        <a className="norm-link" href="https://www.infoleg.gob.ar/" target="_blank" rel="noopener noreferrer">
          Buscar en InfoLEG
        </a>
        <a className="norm-link" href="https://www.saij.gob.ar/" target="_blank" rel="noopener noreferrer">
          Buscar en SAIJ
        </a>
        <a
          className="norm-link"
          href="https://www.argentina.gob.ar/uif/normativa/resoluciones"
          target="_blank"
          rel="noopener noreferrer"
        >
          Resoluciones UIF
        </a>
        <a
          className="norm-link"
          href="https://www.bcra.gob.ar/SistemasFinancierosYdePagos/Comunicaciones.asp"
          target="_blank"
          rel="noopener noreferrer"
        >
          Comunicaciones BCRA
        </a>
      </div>

      <div className="field-label">Términos sugeridos para la búsqueda periódica</div>
      <div className="mono" style={{ marginBottom: 16, lineHeight: 1.6 }}>
        Resolución UIF 200/2024 · proveedores de servicios de pago · lavado de activos PSP · Salario Mínimo
        Vital y Móvil · Comunicación BCRA PSP · Ley 25.326 protección de datos
      </div>

      <div className="field-label">Registrar verificación</div>
      <form className="log-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Norma revisada (ej: Res. UIF 200/2024)"
          value={norma}
          onChange={(event) => setNorma(event.target.value)}
          aria-label="Norma revisada"
        />
        <select
          value={resultado}
          onChange={(event) => setResultado(event.target.value as NormEntry["resultado"])}
          aria-label="Resultado de la verificación"
        >
          <option value="OK">Sin cambios</option>
          <option value="WARN">Cambio detectado</option>
          <option value="PENDING">Pendiente revisar</option>
        </select>
        <input
          type="text"
          placeholder="Link (opcional)"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          aria-label="Link de referencia"
        />
        <button className="btn solid" type="submit" disabled={loading}>
          Registrar
        </button>
      </form>

      <div>
        {entries.map((entry) => (
          <div className="log-row" key={entry.id}>
            <span className="dt">{new Date(entry.createdAt).toLocaleDateString("es-AR")}</span>
            <span>{entry.norma}</span>
            <span className={`res ${entry.resultado === "OK" ? "ok" : entry.resultado === "WARN" ? "warn" : "pend"}`}>
              {RESULT_LABELS[entry.resultado]}
            </span>
            <span className="mono">{entry.link ? <a href={entry.link}>{entry.link}</a> : "—"}</span>
          </div>
        ))}
        {entries.length === 0 ? <div className="muted">Sin verificaciones registradas aún.</div> : null}
      </div>

      <div className="shared-note">
        Esta bitácora se guarda en la base de datos del proyecto: cualquier miembro del equipo puede registrar
        verificaciones normativas periódicas.
      </div>
    </div>
  );
}
