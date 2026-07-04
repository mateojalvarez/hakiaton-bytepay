---
name: aml-ar-compliance-sync
description: >
  Use this skill whenever the user asks to update, sync, review, or audit Bytepay's
  fraud/mule-account detection algorithm (lib/detection/engine.ts and related files) against
  Argentine AML/CFT regulations (LA/FT/FP, UIF, BCRA, Ley 27.739), or mentions the two source
  Google Docs ("Guía Integral: Sistemas de Monitoreo Transaccional" and "Informe Técnico de
  Cumplimiento: Optimización del Sistema de Monitoreo PLA/FT/FP"). Trigger this proactively any
  time the user says things like "revisá si cambió la normativa", "actualizá el algoritmo con
  las nuevas regulaciones", "¿estamos cumpliendo con la UIF?", "sincronizá los umbrales", or asks
  about compliance drift between the codebase and current Argentine regulation, even if they
  don't name the files explicitly. This skill NEVER edits main/production directly — it always
  produces a branch + PR for human review, because these are compliance-sensitive changes.
---

# Sincronización de compliance AML/CFT (Argentina) ↔ algoritmo de detección de Bytepay

## Qué hace esta skill

Mantiene el motor de detección de cuentas mula de Bytepay (`lib/detection/engine.ts` y
archivos relacionados en el repo Next.js) alineado con la normativa argentina vigente de
Prevención de Lavado de Activos, Financiación del Terrorismo y de la Proliferación de Armas de
Destrucción Masiva (LA/FT/FP). Compara lo que dicen las fuentes regulatorias contra lo que el
código efectivamente implementa hoy, y cuando hay una discrepancia, **propone un diff/PR — nunca
aplica el cambio directo ni mergea sola.**

Esta es una tarea de **compliance**, no una refactorización común: un cambio mal aplicado puede
significar que Bytepay deje de reportar operaciones que la UIF exige reportar, o que sobre-alerte
y quede expuesta a reclamos. Por eso el flujo siempre termina en revisión humana con trazabilidad
de la fuente normativa citada.

## Flujo de trabajo (seguir en orden)

### Paso 1 — Traer las fuentes regulatorias actuales

1. Leer los dos documentos internos vía el conector de Google Drive/Docs (no uses una copia
   vieja en memoria ni asumas contenido — siempre traé la versión actual):
   - "Guía Integral: Sistemas de Monitoreo Transaccional y Prevención de LA/FT/FP"
     (`docs.google.com/document/d/1p3oLrbMHJAYL6EneM9qeaLRhUuom2jCKBewzrL9zG1g`)
   - "Informe Técnico de Cumplimiento: Optimización del Sistema de Monitoreo PLA/FT/FP 2025-2026"
     (`docs.google.com/document/d/19JD7-AB1kHcBwJNQ3d6EMhuMgg4K29oS1Evax9uYWJ0`)
   - Si no hay conector de Google Drive/Docs disponible en la sesión, pedile al usuario que lo
     conecte antes de seguir — no intentes adivinar el contenido de los docs.
2. Extraer de cada doc: normas citadas (leyes, resoluciones UIF, comunicaciones BCRA), fechas de
   vigencia, umbrales numéricos (montos, plazos de reporte), tipologías de riesgo mencionadas, y
   la fecha de la última actualización del propio documento (buscar encabezados o notas de
   versión).
3. **Chequeo de vigencia**: si la norma más reciente citada en los docs tiene más de ~6 meses de
   antigüedad respecto a la fecha actual, o si el doc no menciona ninguna actualización en ese
   período, tratalo como potencialmente desactualizado y pasá al Paso 2. Si los docs están
   claramente al día, podés saltar directo al Paso 3.

### Paso 2 — Verificar contra fuentes oficiales (solo si el Paso 1 sugiere desactualización)

Ver `references/fuentes_oficiales_ar.md` para la lista de sitios oficiales (UIF, BCRA, InfoLEG)
y cómo buscar en ellos. Buscá específicamente resoluciones UIF o comunicaciones BCRA posteriores
a la última fecha citada en los docs internos que sean relevantes para monitoreo transaccional,
sujetos obligados de billeteras virtuales/PSP, o umbrales de reporte. Si encontrás algo más
nuevo que no está reflejado en los docs internos:
- Señalalo explícitamente en tu resumen al usuario ("Los docs internos citan la Resolución X de
  [fecha], pero encontré la Resolución Y de [fecha más reciente] que parece reemplazarla/
  actualizarla").
- No lo trates como verdad absoluta sin más — las fuentes oficiales priman, pero si hay
  ambigüedad interpretativa, decilo y dejá que el equipo de compliance humano lo confirme antes
  de tocar código.

### Paso 3 — Mapear requisitos normativos a parámetros del código

Extraé de las fuentes (docs + oficiales si aplicó el Paso 2) una lista de "requisitos concretos
y verificables" — no resúmenes generales. Por ejemplo: "el umbral de reporte por transacción es
de $X", "hay que reportar operaciones que en 30 días superen $Y", "las billeteras virtuales son
sujetos obligados desde tal fecha", "hay que conservar registros por N años". Ignorá contenido
puramente narrativo/contextual que no se traduzca en un parámetro, regla o categoría del motor.

### Paso 4 — Localizar y comparar contra el código actual

Ver `references/checklist_repo.md` para la lista exacta de archivos a revisar y el orden en que
tocarlos. En resumen:
- `lib/detection/engine.ts` — constantes y reglas de scoring
- `lib/detection/types.ts` — categorías/tipos, si la norma agrega o redefine una tipología
- `evidenceLabels.ts` — solo si hay campos nuevos de evidencia que la norma exige registrar
- `Dashboard.tsx` — bandas alto/medio/bajo de la UI, si cambian los umbrales

Para cada requisito del Paso 3, buscá el valor/regla equivalente en el código y compará. Armá una
tabla mental (o escrita) de: `requisito normativo → ubicación actual en código → valor actual →
valor requerido → ¿coinciden?`.

### Paso 5 — Si hay discrepancias: crear branch + PR (nunca editar main directo)

1. Creá una branch nueva, con nombre descriptivo, ej. `compliance/sync-uif-res-XXXX-YYYYMMDD`.
2. Aplicá los cambios mínimos necesarios en los archivos identificados en el Paso 4.
3. Corré la validación técnica antes de abrir el PR:
   ```
   npx tsc --noEmit
   npm run build
   ```
   Si hay que re-ingerir el dataset para que el dashboard refleje los nuevos umbrales:
   ```
   npm run seed
   ```
   (o `POST /api/ingest` si el flujo del proyecto lo requiere). No abras el PR si estos pasos
   fallan — arreglá primero o informá el bloqueo al usuario.
4. Escribí el PR usando la plantilla en `references/pr_changelog_template.md`. Es obligatorio
   citar la fuente normativa exacta (ley/resolución + fecha + link o referencia al doc) para
   cada cambio — un PR de compliance sin trazabilidad de fuente no sirve para una auditoría.
5. **Nunca mergees el PR vos.** Dejalo abierto para revisión humana, y avisale al usuario que
   está listo para revisar, con un resumen corto de qué cambió y por qué.

### Paso 6 — Si NO hay discrepancias

Informá igual al usuario que se hizo la verificación, qué fuentes se consultaron (con fecha de
consulta), y que el código está alineado. No abras un PR vacío.

## Qué hacer si algo no está claro

- Si un requisito normativo es ambiguo o el docs interno y la fuente oficial se contradicen: no
  lo resuelvas por tu cuenta. Presentá ambas lecturas al usuario/equipo de compliance y esperá
  confirmación antes de tocar código.
- Si no encontrás dónde vive un parámetro en el código (la estructura del repo cambió desde que
  se escribió esta skill): buscá con grep/ripgrep por palabras clave del requisito (montos,
  nombres de categorías, "threshold", "umbral") antes de asumir que no existe.
- Si el cambio normativo implica una decisión de producto (no solo un ajuste de umbral) — por
  ejemplo, una nueva obligación de reporte que requiere un flujo nuevo — no lo implementes vos;
  documentalo como hallazgo y proponé que se convierta en una tarea de producto aparte.

## Archivos de referencia

- `references/checklist_repo.md` — checklist exacto de archivos del repo Next.js a tocar/validar
- `references/fuentes_oficiales_ar.md` — fuentes oficiales argentinas y cómo verificarlas
- `references/pr_changelog_template.md` — plantilla obligatoria para el PR/changelog de compliance