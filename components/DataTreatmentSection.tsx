"use client";

import { useMasking } from "@/components/MaskingProvider";

export function DataTreatmentSection() {
  const { maskNames, setMaskNames } = useMasking();

  return (
    <section className="section" id="sec-datos">
      <div className="section-head">
        <h2>Tratamiento de datos personales</h2>
        <div className="note">
          Ley 25.326 y Convenio 108+ (Ley 27.483 y 27.699) — minimización, finalidad y seguridad de los datos que
          maneja este artefacto.
        </div>
      </div>
      <div className="card">
        <div className="toggle-row" style={{ marginBottom: 14 }}>
          <label className="switch">
            <input
              type="checkbox"
              checked={maskNames}
              onChange={(event) => setMaskNames(event.target.checked)}
            />
            <span className="slider" />
          </label>
          <span>
            Enmascarar nombres de titulares en pantalla (activado por defecto —{" "}
            <b style={{ color: "var(--gold)" }}>principio de minimización</b>)
          </span>
        </div>
        <div className="muted" style={{ fontSize: "12.5px", lineHeight: 1.7 }}>
          Este artefacto trata datos personales (nombre y patrón transaccional de personas físicas) y les aplica
          los siguientes principios:
          <br />
          <br />
          <b style={{ color: "var(--text)" }}>Calidad y finalidad (Art. 4, Ley 25.326):</b> los datos se usan
          exclusivamente para scoring de riesgo LA/FT/FP, no para otro fin.
          <br />
          <b style={{ color: "var(--text)" }}>Minimización:</b> el nombre completo se enmascara por defecto en la
          vista; solo se muestra completo si un usuario autorizado lo revela conscientemente.
          <br />
          <b style={{ color: "var(--text)" }}>Seguridad (Art. 9):</b> el almacenamiento de este prototipo es apto
          para la muestra del desafío, no para datos reales de usuarios de producción.
          <br />
          <b style={{ color: "var(--text)" }}>Convenio 108+ (proporcionalidad y responsabilidad proactiva):</b> el
          motor solo recolecta las variables transaccionales necesarias para el score — no incorpora datos
          sensibles (salud, afiliación sindical, origen étnico) que el Convenio define como categoría reforzada.
        </div>
      </div>
    </section>
  );
}
