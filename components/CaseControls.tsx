"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ConfirmActionModal } from "@/components/ConfirmActionModal";

type CaseControlsProps = {
  caseId: string;
  currentStatus: string;
  currentDecision: string;
  currentAssignee: string | null;
  suggestedActions: string[];
};

type PendingAction = {
  title: string;
  description: string;
  confirmLabel: string;
  run: () => Promise<void>;
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Abierto",
  IN_REVIEW: "En revisión",
  ESCALATED: "Escalado",
  CLOSED: "Cerrado"
};

const DECISION_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  FALSE_POSITIVE: "Falso positivo",
  CONFIRM_ROS: "Confirmar ROS"
};

export function CaseControls({
  caseId,
  currentStatus,
  currentDecision,
  currentAssignee,
  suggestedActions
}: CaseControlsProps) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [decision, setDecision] = useState(currentDecision);
  const [assignee, setAssignee] = useState(currentAssignee ?? "");
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  async function patchCase(action?: string) {
    const response = await fetch(`/api/cases/${caseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        decision,
        assignee: assignee.trim() || null,
        action
      })
    });

    if (!response.ok) {
      setMessage("No se pudo actualizar el caso.");
      return;
    }

    setMessage(action ? `Acción registrada: ${action}` : "Caso actualizado.");
    router.refresh();
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!comment.trim()) return;

    const response = await fetch(`/api/cases/${caseId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: comment })
    });

    if (!response.ok) {
      setMessage("No se pudo guardar el comentario.");
      return;
    }

    setComment("");
    setMessage("Comentario agregado.");
    router.refresh();
  }

  function requestSuggestedAction(action: string) {
    setPendingAction({
      title: "Confirmar acción sugerida",
      description: `¿Confirmás aplicar "${action}" sobre esta cuenta? La acción quedará registrada en el timeline del caso.`,
      confirmLabel: `Aplicar ${action}`,
      run: async () => patchCase(action)
    });
  }

  function requestSaveChanges() {
    const statusChanged = status !== currentStatus;
    const decisionChanged = decision !== currentDecision;

    if (!statusChanged && !decisionChanged) {
      void patchCase();
      return;
    }

    const summaryParts = [
      statusChanged
        ? `Estado: ${STATUS_LABELS[currentStatus] ?? currentStatus} → ${STATUS_LABELS[status] ?? status}`
        : null,
      decisionChanged
        ? `Decisión: ${DECISION_LABELS[currentDecision] ?? currentDecision} → ${DECISION_LABELS[decision] ?? decision}`
        : null
    ].filter(Boolean);

    setPendingAction({
      title: "Confirmar cambios del caso",
      description: `¿Confirmás guardar estos cambios?\n${summaryParts.join("\n")}`,
      confirmLabel: "Guardar cambios",
      run: async () => patchCase()
    });
  }

  async function confirmPendingAction() {
    if (!pendingAction) return;
    await pendingAction.run();
    setPendingAction(null);
  }

  return (
    <>
      <div className="card stack">
        <h3>Accionar sobre el caso</h3>
        <label className="mono" htmlFor="case-status">
          Estado
        </label>
        <select id="case-status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="OPEN">Abierto</option>
          <option value="IN_REVIEW">En revisión</option>
          <option value="ESCALATED">Escalado</option>
          <option value="CLOSED">Cerrado</option>
        </select>

        <label className="mono" htmlFor="case-assignee">
          Agente asignado
        </label>
        <input
          id="case-assignee"
          placeholder="Nombre del agente"
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
        />

        <label className="mono" htmlFor="case-decision">
          Decisión
        </label>
        <select id="case-decision" value={decision} onChange={(event) => setDecision(event.target.value)}>
          <option value="PENDING">Pendiente</option>
          <option value="FALSE_POSITIVE">Falso positivo</option>
          <option value="CONFIRM_ROS">Confirmar ROS</option>
        </select>

        <button className="btn solid" onClick={requestSaveChanges} type="button">
          Guardar cambios
        </button>

        <div className="stack">
          <div className="mono">Acciones compensatorias sugeridas</div>
          <div className="row">
            {suggestedActions.map((action) => (
              <button className="btn ghost" key={action} onClick={() => requestSuggestedAction(action)} type="button">
                {action}
              </button>
            ))}
          </div>
        </div>

        <form className="stack" onSubmit={submitComment}>
          <label className="mono" htmlFor="case-comment">
            Comentario de revisión
          </label>
          <textarea
            id="case-comment"
            placeholder="Registrar observaciones, pedido de documentación o justificación del cierre..."
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <button className="btn" type="submit">
            Agregar comentario
          </button>
        </form>

        {message ? <div className="mono">{message}</div> : null}
      </div>

      <ConfirmActionModal
        confirmLabel={pendingAction?.confirmLabel}
        description={pendingAction?.description ?? ""}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmPendingAction()}
        open={pendingAction !== null}
        title={pendingAction?.title ?? ""}
      />
    </>
  );
}
