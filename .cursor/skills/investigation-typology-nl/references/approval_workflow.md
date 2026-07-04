# Workflow del agente aprobador

## 1. Listar pendientes

```bash
curl "http://localhost:3000/api/typologies?status=PENDING_APPROVAL"
```

O vía Prisma:

```typescript
await prisma.investigationTypology.findMany({
  where: { status: "PENDING_APPROVAL" },
  orderBy: { createdAt: "asc" }
});
```

## 2. Revisar propuesta

Por cada tipología pendiente, verificar:

| Campo | Uso |
|-------|-----|
| `sourcePrompt` | Prompt original del analista |
| `pillar` | Dónde implementar la regla |
| `detectionHints.conditions` | Lógica a traducir a código |
| `detectionHints.suggestedWeight` | Peso inicial |
| `detectionHints.suggestedActions` | Acciones compensatorias |
| `similarTo` | ¿Duplica regla existente? |

Si duplica regla existente sin variante justificada → marcar `REJECTED` con `reviewNotes`.

## 3. Implementar regla

Branch: `typology/{slug}-YYYYMMDD`

En `lib/detection/engine.ts`, agregar señal en la función del pilar:

```typescript
signals.push(signal(
  account,
  "velocity_structuring",  // pillar de la tipología
  "slug-de-la-tipologia",  // rule id = slug
  suggestedWeight,
  description,
  { /* evidence from conditions */ },
  "slug_o_detected_type",
  suggestedActions
));
```

Si hay campos nuevos en evidence → `lib/detection/evidenceLabels.ts`.

## 4. Validar

```bash
npx tsc --noEmit
npm run build
npm run seed
```

## 5. Marcar aprobada

```typescript
await prisma.investigationTypology.update({
  where: { id: "..." },
  data: {
    status: "APPROVED",
    reviewedAt: new Date(),
    reviewNotes: "Regla implementada en engine.ts como {rule-id}"
  }
});
```

## 6. PR obligatorio

Incluir en el body:

```markdown
## Tipología aprobada
- Slug: {slug}
- Pilar: {pillarLabel}
- Prompt original: {sourcePrompt}

## Cambios técnicos
- Regla `{rule-id}` en `{función}()`
- Peso: {weight}

## Validación
- [x] tsc + build + seed

## Revisión humana
- [ ] Compliance / Fraude confirma lógica
- [ ] No mergear automáticamente
```

**Nunca mergear el PR automáticamente.**
