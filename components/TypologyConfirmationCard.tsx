import type { TypologyProposal } from "@/lib/typologies/types";

type TypologyConfirmationCardProps = {
  proposal: TypologyProposal;
};

export function TypologyConfirmationCard({ proposal }: TypologyConfirmationCardProps) {
  return (
    <article className="card stack typology-preview">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div className="stack" style={{ gap: 6 }}>
          <h3 style={{ margin: 0 }}>{proposal.name}</h3>
          <span className="mono muted">{proposal.slug}</span>
        </div>
        <span className="badge pillar-badge">{proposal.pillarLabel}</span>
      </div>

      <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
        {proposal.description}
      </p>

      <div className="stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 14 }}>Pilar asignado</strong>
        <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>
          <span className="mono">{proposal.pillar}</span> — {proposal.rationale}
        </p>
      </div>

      {proposal.similarTo ? (
        <div className="stack" style={{ gap: 6 }}>
          <strong style={{ fontSize: 14 }}>Similar a tipología existente</strong>
          <span className="badge type">{proposal.similarTo}</span>
        </div>
      ) : null}

      <div className="stack" style={{ gap: 8 }}>
        <strong style={{ fontSize: 14 }}>Criterios de detección sugeridos</strong>
        <ul className="typology-hints">
          {proposal.detectionHints.conditions.map((condition) => (
            <li key={condition}>{condition}</li>
          ))}
        </ul>
      </div>

      <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
        <span className="badge medium">Peso sugerido: {proposal.detectionHints.suggestedWeight}</span>
        {proposal.detectionHints.suggestedActions.map((action) => (
          <span className="badge type" key={action}>
            {action}
          </span>
        ))}
      </div>

      <p className="muted status-pending" style={{ margin: 0, fontSize: 13 }}>
        Al confirmar, la tipología quedará pendiente de aprobación por un agente antes de integrarse al motor.
      </p>
    </article>
  );
}
