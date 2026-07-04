import type { CustomTypologyView } from "@/lib/typologies/types";

type CustomTypologiesPanelProps = {
  typologies: CustomTypologyView[];
};

const STATUS_LABELS: Record<CustomTypologyView["status"], string> = {
  PENDING_APPROVAL: "Pendiente",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada"
};

const STATUS_CLASS: Record<CustomTypologyView["status"], string> = {
  PENDING_APPROVAL: "status-pending-badge",
  APPROVED: "status-approved-badge",
  REJECTED: "status-rejected-badge"
};

export function CustomTypologiesPanel({ typologies }: CustomTypologiesPanelProps) {
  if (typologies.length === 0) {
    return (
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Tipologías custom</h2>
            <p className="sub" style={{ margin: "8px 0 0" }}>
              Tipologías generadas desde lenguaje natural, pendientes de aprobación e integración al motor.
            </p>
          </div>
        </div>
        <div className="card soft">
          <p className="muted" style={{ margin: 0 }}>
            Aún no hay tipologías custom registradas.{" "}
            <a href="/tipologias/nueva" style={{ color: "var(--gold)" }}>
              Crear la primera
            </a>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Tipologías custom</h2>
          <p className="sub" style={{ margin: "8px 0 0" }}>
            Registro de tipologías propuestas por analistas. Las pendientes requieren aprobación de un agente.
          </p>
        </div>
        <a className="btn ghost" href="/tipologias/nueva">
          Nueva tipología
        </a>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Pilar</th>
              <th>Estado</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {typologies.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="stack" style={{ gap: 4 }}>
                    <strong>{item.name}</strong>
                    <span className="mono muted">{item.slug}</span>
                  </div>
                </td>
                <td>
                  <span className="badge pillar-badge">{item.pillarLabel}</span>
                </td>
                <td>
                  <span className={`badge ${STATUS_CLASS[item.status]}`}>
                    {STATUS_LABELS[item.status]}
                  </span>
                </td>
                <td className="mono muted">
                  {new Date(item.createdAt).toLocaleDateString("es-AR")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
