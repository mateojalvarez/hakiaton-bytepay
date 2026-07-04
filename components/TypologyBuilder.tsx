"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmActionModal } from "@/components/ConfirmActionModal";
import { TypologyConfirmationCard } from "@/components/TypologyConfirmationCard";
import type { TypologyProposal } from "@/lib/typologies/types";

export function TypologyBuilder() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [proposal, setProposal] = useState<TypologyProposal | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  async function handleGenerate() {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const response = await fetch("/api/typologies/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo generar la tipología.");
      }

      setProposal(data.proposal);
    } catch (generateError) {
      setProposal(null);
      setError(generateError instanceof Error ? generateError.message : "Error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!proposal) return;

    setConfirming(true);
    setError(null);

    try {
      const response = await fetch("/api/typologies/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proposal)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo confirmar la tipología.");
      }

      setShowConfirmModal(false);
      setSuccess(`Tipología "${proposal.name}" enviada a aprobación (slug: ${data.slug}).`);
      setProposal(null);
      setPrompt("");
      router.refresh();
    } catch (confirmError) {
      setError(confirmError instanceof Error ? confirmError.message : "Error inesperado.");
    } finally {
      setConfirming(false);
    }
  }

  if (success) {
    return (
      <section className="card stack">
        <h3 style={{ margin: 0 }}>Tipología registrada</h3>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
          {success}
        </p>
        <div className="row">
          <Link className="btn solid" href="/">
            Volver al dashboard
          </Link>
          <button
            className="btn ghost"
            onClick={() => setSuccess(null)}
            type="button"
          >
            Crear otra tipología
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="stack" style={{ gap: 20 }}>
      <div className="card stack">
        <label className="mono" htmlFor="typology-prompt">
          Describí el patrón sospechoso en lenguaje natural
        </label>
        <textarea
          className="typology-textarea"
          id="typology-prompt"
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ej.: Cuentas que reciben transferencias de muchos CUIT distintos y las reenvían en menos de 1 hora, manteniendo saldo neto cercano a cero."
          rows={6}
          value={prompt}
        />
        <div className="row">
          <button
            className="btn solid"
            disabled={loading || prompt.trim().length < 20}
            onClick={handleGenerate}
            type="button"
          >
            {loading ? "Generando..." : "Generar tipología"}
          </button>
          {prompt.trim().length > 0 && prompt.trim().length < 20 ? (
            <span className="muted" style={{ fontSize: "12px" }}>
              Mínimo 20 caracteres ({prompt.trim().length}/20)
            </span>
          ) : null}
          {proposal ? (
            <button
              className="btn ghost"
              onClick={() => {
                setProposal(null);
                setError(null);
              }}
              type="button"
            >
              Cancelar preview
            </button>
          ) : null}
        </div>
        {error ? <p className="muted" style={{ color: "var(--risk)", margin: 0 }}>{error}</p> : null}
      </div>

      {proposal ? (
        <>
          <TypologyConfirmationCard proposal={proposal} />
          <div className="row">
            <button
              className="btn solid"
              disabled={confirming}
              onClick={() => setShowConfirmModal(true)}
              type="button"
            >
              Confirmar y enviar a aprobación
            </button>
            <button
              className="btn ghost"
              disabled={loading}
              onClick={handleGenerate}
              type="button"
            >
              Regenerar
            </button>
          </div>
        </>
      ) : null}

      <ConfirmActionModal
        confirmLabel={confirming ? "Guardando..." : "Confirmar"}
        description={`Se registrará la tipología "${proposal?.name ?? ""}" bajo el pilar ${proposal?.pillarLabel ?? ""}, pendiente de aprobación por un agente antes de integrarse al motor de detección.`}
        onCancel={() => !confirming && setShowConfirmModal(false)}
        onConfirm={handleConfirm}
        open={showConfirmModal}
        title="Confirmar tipología de investigación"
      />
    </section>
  );
}
