---
name: investigation-typology-nl
description: >
  Generates and classifies fraud investigation typologies from natural language prompts using
  Anthropic, maps them to Bytepay fraud pillars, persists pending-approval records, and guides
  approval agents to implement rules in engine.ts. Use when the user asks to create a new
  typology, investigation pattern, or pillar classification from plain language, or to approve
  pending typologies for integration into the detection engine.
---

# Tipologías de investigación desde lenguaje natural

## Qué hace esta skill

Permite crear tipologías de investigación antifraude a partir de descripciones en lenguaje natural.
Anthropic clasifica el patrón bajo uno de los 5 pilares del motor, genera una propuesta de
confirmación, y persiste el registro como `PENDING_APPROVAL` hasta que un agente aprobador lo
integre en `lib/detection/engine.ts`.

## Pilares disponibles

| Clave | Etiqueta UI |
|-------|-------------|
| `velocity_structuring` | Velocity / Estructuración |
| `transaction_graph` | Grafo transaccional |
| `device_telemetry` | Dispositivo / Telemetría |
| `behavior_anomaly` | Anomalía de comportamiento |
| `risk_architecture` | Arquitectura de riesgo |

Ver catálogo completo: [references/pillar_catalog.md](references/pillar_catalog.md)

## Flujo A — Generador (crear tipología)

```
Task Progress:
- [ ] 1. Recibir descripción NL del patrón sospechoso (mín. 20 chars)
- [ ] 2. Generar propuesta vía lib/typologies/generator.ts o POST /api/typologies/generate
- [ ] 3. Presentar confirmación: nombre, slug, pilar, rationale, criterios
- [ ] 4. Tras confirmación humana → POST /api/typologies/confirm
- [ ] 5. Verificar registro PENDING_APPROVAL en dashboard/glosario
```

**Archivos clave:**
- `lib/typologies/generator.ts` — llamada Anthropic
- `app/tipologias/nueva/page.tsx` — UI
- `app/api/typologies/{generate,confirm}/route.ts` — API
- Modelo Prisma: `InvestigationTypology`

**Env requerido:** `ANTHROPIC_API_KEY`

## Flujo B — Aprobador (integrar al motor)

```
Task Progress:
- [ ] 1. Listar tipologías PENDING_APPROVAL (GET /api/typologies?status=PENDING_APPROVAL)
- [ ] 2. Revisar detectionHints vs reglas existentes en engine.ts
- [ ] 3. Crear branch typology/{slug}-YYYYMMDD
- [ ] 4. Implementar regla mínima en engine.ts + evidenceLabels.ts si aplica
- [ ] 5. Validar: npx tsc --noEmit && npm run build && npm run seed
- [ ] 6. Marcar tipología APPROVED (Prisma update o script)
- [ ] 7. Abrir PR con trazabilidad al prompt original — NUNCA mergear automáticamente
```

Ver workflow detallado: [references/approval_workflow.md](references/approval_workflow.md)

## Qué NO hacer

- No integrar tipologías custom al motor sin aprobación explícita
- No mergear PRs de tipología automáticamente
- No asumir pilar sin pasar por generator.ts o confirmación humana
- No duplicar slugs (409 en confirm)

## Recursos adicionales

- [references/pillar_catalog.md](references/pillar_catalog.md) — pilares + reglas ejemplo
- [references/prompt_examples.md](references/prompt_examples.md) — prompts NL → tipología esperada
- [references/approval_workflow.md](references/approval_workflow.md) — flujo aprobador → engine.ts
