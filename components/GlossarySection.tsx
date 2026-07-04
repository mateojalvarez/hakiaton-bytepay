import type { CustomTypologyView } from "@/lib/typologies/types";

const TERMS = [
  {
    term: "Score de riesgo",
    definition: "Suma ponderada de señales explicables en una escala 0-100. El flujo operativo abre casos desde score >= 50 o ante señales críticas."
  },
  {
    term: "Velocity / ráfaga",
    definition: "Concentración de ingresos en ventanas cortas. En el motor, cinco o más ingresos en 10 minutos elevan la severidad."
  },
  {
    term: "Estructuración",
    definition: "Fraccionamiento de montos para operar cerca de un umbral de reporte sin cruzarlo, típicamente asociado a structuring o pitufeo."
  },
  {
    term: "Pass-through",
    definition: "Cuenta puente que recibe fondos y los egresa rápidamente, manteniendo saldo neto cercano a cero."
  },
  {
    term: "Hub",
    definition: "Cuenta que se vuelve centro de recepción o dispersión hacia muchas contrapartes sin relación aparente."
  },
  {
    term: "Cadena circular",
    definition: "Movimiento de fondos entre billeteras BYT que retorna al origen o a una cuenta vinculada para dificultar trazabilidad."
  },
  {
    term: "Device fingerprinting",
    definition: "Detección de múltiples cuentas operando desde el mismo device_id, hardware o huella técnica."
  },
  {
    term: "Viaje imposible",
    definition: "Sesiones geográficamente incompatibles por distancia y tiempo, como actividad en ciudades lejanas con pocos minutos de diferencia."
  },
  {
    term: "Anomalía de comportamiento",
    definition: "Desviación frente al baseline del propio usuario, como saltos de volumen, nuevos hábitos horarios o cambios abruptos de perfil."
  },
  {
    term: "ROS",
    definition: "Reporte de Operación Sospechosa ante la UIF cuando Compliance concluye que la operación debe reportarse."
  },
  {
    term: "SMVM",
    definition: "Salario Mínimo, Vital y Móvil. Se usa como unidad de referencia para umbrales regulatorios; el modelo toma $372.400."
  },
  {
    term: "Caso accionable",
    definition: "Agrupación de alertas por cuenta con estado, asignación, timeline, comentarios, decisión y acciones compensatorias sugeridas."
  }
];

const STATUS_LABELS: Record<CustomTypologyView["status"], string> = {
  PENDING_APPROVAL: "Pendiente de aprobación",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada"
};

type GlossarySectionProps = {
  customTypologies?: CustomTypologyView[];
};

export function GlossarySection({ customTypologies = [] }: GlossarySectionProps) {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Glosario</h2>
          <p className="sub" style={{ margin: "8px 0 0" }}>
            Definiciones operativas para interpretar las alertas, tipologías y acciones del contexto de
            Riesgo y Fraude.
          </p>
        </div>
      </div>

      <div className="glossary-grid">
        {TERMS.map((item) => (
          <article className="card soft glossary-term" key={item.term}>
            <h3>{item.term}</h3>
            <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>
              {item.definition}
            </p>
          </article>
        ))}

        {customTypologies.map((item) => (
          <article className="card soft glossary-term typology-custom-term" key={item.id}>
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <h3 style={{ margin: 0 }}>{item.name}</h3>
              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                <span className="badge type">Custom</span>
                <span className={`badge ${item.status === "PENDING_APPROVAL" ? "status-pending-badge" : item.status === "APPROVED" ? "status-approved-badge" : "status-rejected-badge"}`}>
                  {STATUS_LABELS[item.status]}
                </span>
              </div>
            </div>
            <p className="muted" style={{ margin: "8px 0", lineHeight: 1.55 }}>
              {item.description}
            </p>
            <span className="badge pillar-badge">{item.pillarLabel}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
