export function DashboardFooter() {
  return (
    <footer className="dashboard-footer">
      <p>
        <b>Base normativa:</b> Resolución UIF 200/2024 (Art. 34) es el marco exclusivo para PSP,
        proveedores de cobro, agregadores y OPNFC. Exige parametrizar el motor de reglas para detectar
        fraccionamiento (smurfing), múltiples cuentas asociadas a un mismo dispositivo y triangulación
        de fondos sin justificación económica. Las tipologías que distingue este modelo mapean a las 6
        tipologías regionales del Informe GAFILAT 2025:{" "}
        <span className="badge type">structuring</span> = fraccionamiento/&quot;pitufeo&quot;,{" "}
        <span className="badge type">hub</span> = uso de terceros/cuentas mula,{" "}
        <span className="badge type">pass_through</span> = cuentas puente para dispersión rápida de
        fondos.
      </p>

      <p>
        <b>Plazos de reporte (ROS):</b> 24 horas desde que el Oficial de Cumplimiento concluye que una
        operación es sospechosa de lavado de activos, sin superar los 90 días corridos desde la
        operación; 24 horas desde la operación misma para financiación del terrorismo o de la
        proliferación (Res. UIF 56/2024, vigente bajo la 200/2024).
      </p>

      <p>
        <b>Umbrales de referencia para PSP (Res. 200/2024, en SMVM):</b> identificación de titulares
        con depósitos en efectivo mensuales ≥ 2 SMVM · identificación obligatoria del DNI del
        depositante ≥ 20 SMVM · cuentas de Inclusión Financiera (DDS) con límite de 12 SMVM mensuales o
        120 SMVM anuales, superado el cual el motor debe forzar el reperfilamiento a DDM (Art. 4). La
        Resolución UIF 78/2025 (eliminación de DDJJ impositivas, umbrales de 40/750 SMVM) rige para
        entidades financieras, casas de cambio, escribanos y registros — no alcanza a los PSP, que
        continúan bajo el estándar más estricto de la 200/2024.
      </p>

      <p>
        <b>Importante — reperfilamiento no es lo mismo que fraude:</b> superar el umbral DDS es una
        obligación de cumplimiento (recategorizar al cliente y pedir documentación adicional), no una
        acusación. El dashboard separa esta métrica del score de riesgo para evitar que el equipo de
        Compliance trate a un trabajador que simplemente ganó más ese mes como sospechoso de lavado.
      </p>

      <p>
        <b>Cuello de botella declarado:</b> la tipología &quot;sofisticada&quot; está diseñada deliberadamente
        para evadir reglas simples de umbral. Solo aparece con recall aceptable combinando varias
        señales (retención de fondos + volumen vs. baseline). Antes de producción, los pesos de cada
        señal deben calibrarse con datos históricos reales y revisarse trimestralmente para reducir
        falsos positivos sin degradar cobertura de riesgo.
      </p>

      <p>
        <b>Arquitectura recomendada para producción:</b> el motor transaccional debería limitarse a
        mover dinero y emitir eventos de dominio (<code>TransactionRequested</code>,{" "}
        <code>UserLocationChanged</code>); un Bounded Context de Riesgo separado, que escucha esos
        eventos de forma asíncrona, calcula el score y, si supera el umbral, emite un comando
        compensatorio (<code>HoldTransaction</code>, <code>FreezeAccount</code>) y notifica a
        Compliance. Esto desacopla la velocidad del flujo de pagos de la lógica de riesgo.
      </p>

      <p>
        <b>Integración recomendada — COELSA Prevent + Visa Protect:</b> este modelo mira comportamiento
        acumulado a 30/60 días; COELSA Prevent (impulsado por Visa Protect) entrega un score de riesgo
        en tiempo real transacción por transacción sobre el riel de Pagos en Tiempo Real, con visibilidad
        de punta a punta entre cuenta origen y destino que Bytepay no tiene por sí sola. Son
        complementarios, no redundantes: se sugiere que el score de COELSA alimente como señal adicional
        al Bounded Context de Riesgo descripto arriba, y que este modelo de comportamiento mensual siga
        aportando el contexto histórico por cuenta que un score transaccional aislado no puede ver. Es un
        ítem de roadmap — este prototipo no está integrado con la API real de COELSA.
      </p>

      <p>
        <b>Protección de datos personales:</b> el tratamiento de datos de titulares en este artefacto
        sigue los principios de la Ley 25.326 (calidad, finalidad, seguridad) y del Convenio 108+ (Leyes
        27.483 y 27.699) — minimización, proporcionalidad y responsabilidad proactiva. Ver la sección
        &quot;Tratamiento de datos personales&quot; para el detalle y el control de enmascarado.
      </p>
    </footer>
  );
}
