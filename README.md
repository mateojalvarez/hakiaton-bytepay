# Bytepay Radar Antifraude

Aplicación Next.js para analizar la muestra `Muestreo_1_Ampliado.xlsx`, detectar patrones antifraude desde datos crudos y convertir alertas en casos accionables para agentes de revisión.

## Qué detecta

- Velocity y estructuración: ráfagas de ingresos, montos cerca de umbrales, pass-through.
- Grafos transaccionales: hubs, contrapartes compartidas, ciclos entre cuentas Bytepay.
- Telemetría: device_id compartido, Tor/VPN/datacenter, viajes imposibles.
- Anomalías de comportamiento: volumen vs baseline, actividad nocturna masiva, cambios de perfil seguidos por retiro.
- Acciones compensatorias: `HoldTransaction`, `FreezeAccount`, `MFA` y escalamiento a Compliance como recomendaciones del contexto de Riesgo.

## Arranque local

1. Instalar dependencias:

```bash
npm install
```

2. Levantar Postgres:

```bash
docker compose up -d
```

3. Crear tablas y cliente Prisma:

```bash
npm run prisma:migrate -- --name init
```

4. Cargar la muestra inicial:

```bash
npm run seed
```

5. Ejecutar la app:

```bash
npm run dev
```

Abrir `http://localhost:3000`.

## Configuración

`.env` contiene:

```env
DATABASE_URL="postgresql://bytepay:bytepay@localhost:5432/bytepay_radar?schema=public"
BYTEPAY_SAMPLE_XLSX="/Users/malvarez/Downloads/Muestreo_1_Ampliado.xlsx"
```

## Flujos principales

- `POST /api/ingest`: ingiere un xlsx, persiste crudos, recomputa señales y crea casos.
- `GET /api/cases`: lista casos accionables.
- `GET /api/cases/[id]`: detalle completo con alertas, transacciones, sesiones y cambios de perfil.
- `PATCH /api/cases/[id]`: actualiza estado, asignado, decisión o registra acción aplicada.
- `POST /api/cases/[id]/events`: agrega comentarios al timeline.
- `GET /api/export`: descarga un xlsx con alertas, casos y evidencia.

El archivo original `bytepay_radar_v4.html` se conserva como referencia visual y funcional.
# hakiaton-bytepay
