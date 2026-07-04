# Fuentes oficiales de normativa AML/CFT en Argentina

Usar estas fuentes solo cuando el Paso 1 de `SKILL.md` indique que los docs internos parecen
desactualizados. Priorizar siempre la fuente oficial sobre el doc interno si hay conflicto, pero
señalar la discrepancia al usuario en vez de resolverla en silencio.

## Organismos y sitios

- **UIF (Unidad de Información Financiera)** — autoridad de aplicación de la Ley 25.246 y
  responsable de emitir las resoluciones que rigen a los "Sujetos Obligados" (incluye a
  proveedores de servicios de pago/billeteras virtuales, ver más abajo).
  - Listado de resoluciones generales: `https://www.argentina.gob.ar/uif/normativa/resoluciones`
  - Resoluciones aplicables a todos los Sujetos Obligados:
    `https://www.argentina.gob.ar/uif/normativa-uif/resoluciones-aplicables-todos-los-sujetos-obligados`
  - Resoluciones por tipo de Sujeto Obligado:
    `https://www.argentina.gob.ar/uif/normativa-uif/resoluciones-aplicables-cada-sujeto-obligado`

- **Boletín Oficial de la República Argentina** — texto completo y fecha oficial de publicación
  de cada resolución/ley. Buscar ahí el texto exacto antes de citarlo en un PR.
  `https://www.boletinoficial.gob.ar`

- **BCRA (Banco Central de la República Argentina)** — comunicaciones "A"/"B"/"OPASI" relevantes
  para entidades financieras y, en algunos casos, para proveedores de servicios de pago (PSP).
  Buscar en `bcra.gob.ar` sección normativa.

- **InfoLEG / SAIJ** — texto consolidado de leyes (ej. Ley 25.246, Ley 27.739) con sus reformas.

## Normativa de base relevante para Bytepay (billetera digital / PSP)

- **Ley N° 25.246** — ley madre de prevención de LA/FT, define a los "Sujetos Obligados" en su
  artículo 20 y las obligaciones de reporte en el artículo 21.
- **Ley N° 27.739** (reforma 2024) — sustituyó el artículo 20 de la Ley 25.246 e incorporó
  expresamente como Sujetos Obligados a los **emisores, operadores y proveedores de servicios de
  cobro y/o pago** (inciso 5) y a proveedores de servicios de activos virtuales, entre otros.
  Esta es la base legal por la que Bytepay como billetera digital es Sujeto Obligado.
- **Resolución UIF N° 49/2024** — requisitos mínimos de identificación, evaluación, monitoreo,
  administración y mitigación de riesgos LA/FT/FP para Proveedores de Servicios de Activos
  Virtuales (PSAV). Revisar si aplica según cómo esté encuadrada Bytepay.
- **Resolución UIF N° 71/2024** (B.O. 15/5/2024) — reforma de umbrales aplicables bajo el
  esquema de la Resolución UIF N° 127/2012 y modificatorias (perfil de cliente/transaccional).
  Los umbrales de este tipo de resoluciones se actualizan periódicamente — siempre verificar la
  versión consolidada más reciente, no asumir que un valor citado en 2024 sigue vigente.
- **Resolución UIF N° 14/2023** (y sus modificatorias, ej. Resolución 199/2024) — lineamientos
  generales de gestión de riesgos LA/FT/FP para entidades financieras y cambiarias; sirve como
  referencia de la estructura típica que la UIF espera (identificación de riesgo, perfil
  transaccional, reporte de operaciones sospechosas sin demora).

Esta lista **no es exhaustiva ni definitiva** — el marco normativo argentino de AML se actualiza
con frecuencia (varias resoluciones nuevas por año). Tratar esta sección como punto de partida
para la búsqueda, no como la fuente de verdad final: siempre buscar la resolución más reciente
al momento de ejecutar la skill.

## Cómo buscar una actualización

1. Buscar: `Resolución UIF [tema relevante] [año actual]` y `Resolución UIF [tema relevante] sitio:boletinoficial.gob.ar`.
2. Si el resultado es una resolución que **modifica o deroga** una norma citada en los docs
   internos o en esta lista, leer el texto completo en el Boletín Oficial antes de dar por
   válido el cambio.
3. Anotar: número de resolución, fecha de publicación (B.O.), qué artículo/norma modifica, y el
   requisito concreto nuevo (umbral, plazo, categoría de sujeto obligado, etc.).
4. Si hay más de una resolución candidata o el texto es ambiguo respecto a si aplica a billeteras
   digitales tipo Bytepay, marcarlo como "requiere confirmación del equipo de compliance" en el
   PR en vez de asumir.