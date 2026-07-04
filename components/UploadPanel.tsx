"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function UploadPanel() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [label, setLabel] = useState("Muestreo ampliado antifraude");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setStatus("Selecciona un archivo .xlsx para ingerir.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("label", label);
    setLoading(true);
    setStatus("Procesando xlsx, generando alertas y casos...");

    const response = await fetch("/api/ingest", {
      method: "POST",
      body: formData
    });
    const body = await response.json();
    setLoading(false);

    if (!response.ok) {
      setStatus(body.error ?? "No se pudo procesar el archivo.");
      return;
    }

    setStatus(`Dataset creado: ${body.caseCount} casos y ${body.alertCount} alertas.`);
    router.refresh();
  }

  return (
    <form className="card stack" onSubmit={onSubmit}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2>Cargar muestra xlsx</h2>
          <p className="sub" style={{ margin: "8px 0 0" }}>
            Espera las hojas `Cuentas`, `Transacciones`, `Sesiones_Dispositivo`, `Cambios_Perfil` y
            `Diccionario_Datos`.
          </p>
        </div>
      </div>

      <label className="mono" htmlFor="dataset-label">
        Etiqueta del dataset
      </label>
      <input id="dataset-label" value={label} onChange={(event) => setLabel(event.target.value)} />

      <label className="file-label" htmlFor="xlsx-file">
        {file ? file.name : "Seleccionar archivo xlsx"}
      </label>
      <input
        id="xlsx-file"
        className="hidden-input"
        type="file"
        accept=".xlsx"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />

      <div className="row">
        <button className="btn solid" disabled={loading} type="submit">
          {loading ? "Procesando..." : "Ingerir y detectar"}
        </button>
        {status ? <span className="mono">{status}</span> : null}
      </div>
    </form>
  );
}
