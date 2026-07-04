# Checklist del repo Next.js — Bytepay

Este es el mapa concreto del proyecto tal como lo confirmó el equipo. Seguí este orden al
implementar un cambio de compliance:

1. **`lib/detection/engine.ts`**
   Constantes y reglas del motor de scoring. Acá viven los umbrales numéricos (montos, ventanas
   de tiempo, cantidad de contrapartes, etc.) y la lógica que combina señales en un score de
   riesgo. Es el primer lugar a mirar para casi cualquier cambio regulatorio que afecte
   parámetros o pesos.

2. **`lib/detection/types.ts`**
   Solo tocar si el cambio normativo agrega, renombra o redefine una *categoría* de riesgo o
   tipología (no un simple valor numérico). Ejemplo: si aparece una nueva tipología de riesgo
   que la UIF empieza a exigir monitorear explícitamente.

3. **`evidenceLabels.ts`**
   Ampliar solo si hay campos nuevos que deban aparecer en la evidencia de una alerta (por
   ejemplo, si una resolución exige registrar/mostrar un dato adicional para sustentar el
   reporte a la UIF).

4. **Re-ingesta del dataset**
   Si el cambio afecta cómo se calculan las alertas sobre datos ya cargados, correr:
   - `npm run seed`, o
   - `POST /api/ingest`
   según cuál sea el flujo vigente en ese momento del repo (verificar en `package.json` /
   rutas de `api/` cuál sigue existiendo).

5. **`Dashboard.tsx`**
   Alinear las bandas de riesgo (alto/medio/bajo) mostradas en la UI si los umbrales que las
   determinan cambiaron en el motor. Un desfasaje acá es un bug de compliance silencioso: el
   backend puede estar bien pero el dashboard mostrando una banda incorrecta al analista.

6. **Validación técnica obligatoria antes de abrir PR**
   ```
   npx tsc --noEmit
   npm run build
   ```
   Ambos deben pasar sin error. Si `npm run build` falla por algo no relacionado al cambio de
   compliance, informalo igual — no lo ignores ni lo excluyas del PR.

## Notas

- Esta lista refleja la estructura del repo al momento de crear esta skill. Si alguno de estos
  archivos ya no existe o cambió de ubicación, buscá el equivalente más cercano (grep por los
  nombres de constantes de umbral, o por el nombre de la categoría/tipología en cuestión) y
  dejá una nota en el PR mencionando que la estructura del repo cambió desde esta checklist.
- Si el cambio requiere tocar un archivo que no está en esta lista, está bien — esta lista es
  el punto de partida esperado, no una restricción.