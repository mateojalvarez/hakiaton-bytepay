# Ejemplos: aml-ar-compliance-sync

Estos ejemplos siguen el flujo de `SKILL.md`: traer fuentes → mapear requisitos → comparar código →
**branch + PR** (nunca editar `main` directo) → revisión humana.

Archivos de apoyo:
- `references/checklist_repo.md` — orden de archivos a tocar
- `references/fuentes_oficiales_ar.md` — verificación contra UIF/BCRA/B.O.
- `references/pr_changelog_template.md` — cuerpo obligatorio del PR

---

## Ejemplo 1 — Auditoría periódica sin cambios (Paso 6)

**Pedido:** "Revisá si el algoritmo sigue alineado con la normativa"

**Flujo:**

1. **Paso 1:** Leer los dos Google Docs internos (versión actual, no memoria):
   - Guía Integral de Monitoreo Transaccional
   - Informe Técnico PLA/FT/FP 2025-2026
2. **Paso 3:** Extraer requisitos verificables (umbrales, tipologías, plazos).
3. **Paso 4:** Comparar contra `lib/detection/engine.ts` usando `checklist_repo.md`.
4. **Resultado:** Todo coincide → **no abrir PR vacío**.

**Respuesta al usuario:**

```markdown
Verificación completada el [fecha].

Fuentes consultadas:
- Guía Integral (doc interno, última actualización: [fecha del doc])
- Informe Técnico 2025-2026 (doc interno, última actualización: [fecha del doc])

Requisitos verificados (muestra):
| Requisito normativo | Código | Valor actual | Estado |
|---------------------|--------|--------------|--------|
| Piso 20 SMVM ingreso 30d | `uif-20-smvm` | SMVM=372_400 | OK |
| Fraccionamiento cerca de tope reporte | `near-reporting-limit` | 9500–9999 | OK |
| Apertura de caso | `CASE_THRESHOLD` | 50 | OK |

No se detectaron discrepancias. No se abrió PR.
```

---

## Ejemplo 2 — Docs internos desactualizados → verificar fuentes oficiales (Pasos 1–2)

**Pedido:** "Actualizá los umbrales con las nuevas regulaciones"

**Flujo:**

1. **Paso 1:** El Informe Técnico cita Res. UIF 71/2024 pero su nota de versión tiene >6 meses.
2. **Paso 2:** Buscar en `references/fuentes_oficiales_ar.md`:
   - `https://www.argentina.gob.ar/uif/normativa/resoluciones`
   - Boletín Oficial para texto exacto
3. **Hallazgo:** Res. UIF XX/2026 modifica umbrales del esquema 127/2012.
4. Señalar al usuario: *"Los docs internos citan 71/2024; encontré XX/2026 posterior."*

**No tocar código** hasta confirmar con compliance si XX/2026 aplica a PSP/billeteras Bytepay.

---

## Ejemplo 3 — Discrepancia de umbral: SMVM (Pasos 3–5)

**Pedido:** "El SMVM pasó a $400.000 según la Guía Integral"

**Flujo:**

| Paso | Acción |
|------|--------|
| 3 | Requisito: `SMVM = 400_000` (Guía Integral, sección X, fecha doc Y) |
| 4 | Código: `const SMVM = 372_400` en `engine.ts` → **discrepancia** |
| 5 | Branch `compliance/sync-smvm-400k-YYYYMMDD` → cambio mínimo → validar → PR |

**Cambio en branch:**

```typescript
// lib/detection/engine.ts
const SMVM = 400_000;
```

**Checklist post-cambio** (`checklist_repo.md`):

1. `engine.ts` — constante actualizada
2. `types.ts` — no aplica
3. `evidenceLabels.ts` — no aplica (mismos campos)
4. Re-ingesta: `npm run seed`
5. `Dashboard.tsx` — no aplica (SMVM no afecta bandas UI)
6. `npx tsc --noEmit && npm run build`

**PR** (plantilla `pr_changelog_template.md`):

```markdown
## Resumen
Actualiza SMVM de $372.400 a $400.000 en el motor de detección.

## Trazabilidad normativa
| Cambio | Fuente | Fecha vigencia |
|--------|--------|----------------|
| SMVM = 400_000 | Guía Integral, §[X] | [fecha doc] |

## Archivos modificados
- `lib/detection/engine.ts` — `SMVM`

## Validación
- [x] `npx tsc --noEmit`
- [x] `npm run build`
- [x] `npm run seed` (re-ingesta)

## Revisión humana requerida
- [ ] Compliance confirma valor SMVM oficial vigente
- [ ] No mergear automáticamente
```

---

## Ejemplo 4 — Cambio de regla con cita normativa (Pasos 3–5)

**Pedido:** "Velocity debe disparar con 4 ingresos en 10 min según el Informe Técnico"

**Flujo:**

| Requisito normativo | Ubicación código | Actual | Requerido |
|---------------------|------------------|--------|-----------|
| ≥4 ingresos / 10 min | `incoming-velocity` | burst >= 5 | burst >= 4 |

**Branch:** `compliance/velocity-threshold-4-YYYYMMDD`

```typescript
// velocityAndStructuringSignals() en engine.ts
if (burst >= 4 || account.maxTransacciones10min >= 4) {
  signals.push(signal(account, "velocity_structuring", "incoming-velocity", 25, ...));
}
```

Validar, re-ingerir, PR con cita al Informe Técnico (sección + fecha). **No mergear.**

---

## Ejemplo 5 — Regla nueva + evidence labels (Pasos 3–5)

**Pedido:** "La Guía exige alertar egresos en efectivo >5 SMVM en 30d"

**Orden** (`checklist_repo.md`):

1. `engine.ts` — nueva señal en `velocityAndStructuringSignals`
2. `types.ts` — solo si agrega categoría nueva (aquí no)
3. `lib/detection/evidenceLabels.ts` — registrar `cashTotal`, `threshold`
4. Re-ingesta
5. `Dashboard.tsx` — no aplica

```typescript
const cashOut = transactions.filter(t => t.tipo === "egreso" && t.canal === "Efectivo");
const cashTotal = cashOut.reduce((s, t) => s + t.monto, 0);
if (cashTotal >= 5 * SMVM) {
  signals.push(signal(
    account,
    "velocity_structuring",
    "high-cash-outflow",
    20,
    "Egresos en efectivo superan 5 SMVM en el periodo",
    { cashTotal, threshold: 5 * SMVM },
    "structuring",
    ["HoldTransaction"]
  ));
}
```

PR debe citar artículo/resolución de la Guía que exige monitorear este patrón.

---

## Ejemplo 6 — Alinear bandas UI (Paso 4, checklist ítem 5)

**Pedido:** "Alto riesgo desde 65, revisión desde 45"

**Nota:** Cambio de **display** en dashboard; el motor (`CASE_THRESHOLD`) puede seguir en 50.

**Branch:** `compliance/dashboard-risk-bands-YYYYMMDD`

```typescript
// components/Dashboard.tsx
caseItem.riskScore >= 65  // alto
caseItem.riskScore >= 45 && caseItem.riskScore < 65  // medio
```

No requiere re-ingesta. PR con motivo de producto/UI; citar doc interno si define las bandas.

---

## Ejemplo 7 — Calibración FP vs ground truth (Paso 4 + PR)

**Pedido:** "Reducir falsos positivos sin perder mulas"

**Flujo:**

1. Exportar: `GET /api/export?datasetId=...`
2. Comparar `tipo_mula` / `sospecha_cuenta_mula` vs casos generados
3. Identificar reglas con más FP: `uif-20-smvm` (30), `sudden-hub` (30), `anonymous-network` (30)
4. Proponer ajustes (bajar `weight` o endurecer condición) en branch
5. Re-ingerir, documentar impacto en PR (casos antes/después)

**Importante:** calibración heurística ≠ cambio normativo. En el PR distinguir:
- Cambios por **requisito regulatorio** → cita normativa obligatoria
- Cambios por **calibración operativa** → cita dataset, métricas FP/TP, aprobación compliance

---

## Ejemplo 8 — Requisito ambiguo: no tocar código (Paso "Qué hacer si algo no está claro")

**Pedido:** "¿Aplica Res. 78/2025 a nuestras billeteras?"

**Acción:**

- Doc interno dice sí; fuente oficial indica alcance solo entidades financieras
- **No resolver en silencio** — presentar ambas lecturas al usuario
- Documentar hallazgo; **no abrir PR** hasta confirmación del equipo de compliance

---

## Ejemplo 9 — Hallazgo de producto: documentar, no implementar

**Pedido:** "La norma exige reporte ROS en 24h con workflow de escalamiento"

**Acción:**

- El motor (`engine.ts`) cubre detección; el **flujo ROS/plazos** vive fuera del scoring
- Registrar como hallazgo para tarea de producto
- No implementar flujo nuevo en el PR de compliance
- Opcional: issue/ticket con cita normativa (Res. UIF 56/2024, plazos)

---

## Anti-patrones (qué NO hacer)

| ❌ Incorrecto | ✅ Correcto |
|-------------|-------------|
| Editar `main` directo | Branch + PR + revisión humana |
| Asumir contenido de Google Docs | Siempre traer versión actual vía conector |
| PR sin cita normativa | Trazabilidad por cambio (ley/resolución + fecha) |
| Mergear el PR automáticamente | Avisar al usuario que está listo para revisar |
| PR vacío si no hay cambios | Informar verificación al usuario (Ejemplo 1) |
| Implementar flujo ROS nuevo en PR de umbral | Documentar como hallazgo de producto (Ejemplo 9) |
