export function SignalGapsSection() {
  return (
    <section className="section" id="sec-gaps">
      <div className="section-head">
        <h2>Señales evaluadas y descartadas por falta de datos</h2>
        <div className="note">
          La muestra de Bytepay no incluye estos campos. Quedan documentadas para la etapa de producción, no
          simuladas con datos ficticios.
        </div>
      </div>
      <div className="grid gaps-grid">
        <div className="card">
          <div className="field-label" style={{ color: "var(--gold)" }}>
            Huella de dispositivo
          </div>
          <div className="muted" style={{ fontSize: "12.5px", lineHeight: 1.6 }}>
            Múltiples cuentas operando desde el mismo device_id/hardware. Requiere: identificador de dispositivo
            por sesión, fingerprint de navegador o SDK móvil.
          </div>
        </div>
        <div className="card">
          <div className="field-label" style={{ color: "var(--gold)" }}>
            Geolocalización / viaje imposible
          </div>
          <div className="muted" style={{ fontSize: "12.5px", lineHeight: 1.6 }}>
            Actividad en dos ubicaciones incompatibles en minutos. Requiere: IP o coordenadas por transacción con
            timestamp de alta precisión.
          </div>
        </div>
        <div className="card">
          <div className="field-label" style={{ color: "var(--gold)" }}>
            Tor / VPN / datacenter
          </div>
          <div className="muted" style={{ fontSize: "12.5px", lineHeight: 1.6 }}>
            Operaciones desde redes anonimizadoras o IPs de datacenter. Requiere: IP de origen + servicio de
            reputación de IP (ej. MaxMind, IPQualityScore).
          </div>
        </div>
        <div className="card">
          <div className="field-label" style={{ color: "var(--gold)" }}>
            Cambio de credenciales + vaciado
          </div>
          <div className="muted" style={{ fontSize: "12.5px", lineHeight: 1.6 }}>
            Cambio de email/teléfono/contraseña seguido de un intento de retiro. Requiere: log de eventos de
            cuenta (auditoría de perfil) con timestamps.
          </div>
        </div>
      </div>
      <div className="shared-note" style={{ marginTop: 14 }}>
        De las 6 tipologías GAFILAT 2025, <b>&quot;uso de personas jurídicas&quot;, &quot;TBML&quot;</b> y{" "}
        <b>&quot;gatekeepers&quot;</b> quedan fuera de alcance a propósito: Bytepay opera con personas físicas
        (delivery, choferes, freelancers), no con sociedades ni comercio exterior. No es un dato faltante — es
        una decisión de scope del producto.
      </div>
    </section>
  );
}
