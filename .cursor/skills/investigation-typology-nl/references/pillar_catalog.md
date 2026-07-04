# Catálogo de pilares y reglas ejemplo

## Pilares (`FraudCategory`)

### velocity_structuring — Velocity / Estructuración
Ráfagas, fraccionamiento, pass-through, umbrales SMVM.

Reglas ejemplo:
- `incoming-velocity` (25) → structuring
- `near-reporting-limit` (20) → structuring
- `pass-through` (25) → pass_through
- `uif-20-smvm` (30) → sofisticada

### transaction_graph — Grafo transaccional
Hubs, contrapartes, cadenas circulares.

Reglas ejemplo:
- `sudden-hub` (30) → hub
- `circular-chain` (25) → circular
- `many-counterparties` (20) → hub

### device_telemetry — Dispositivo / Telemetría
Device compartido, VPN/Tor, viaje imposible.

Reglas ejemplo:
- `shared-device` (25) → hub
- `anonymous-network` (30) → sofisticada
- `impossible-travel` (25) → sofisticada

### behavior_anomaly — Anomalía de comportamiento
Ratios vs declarado, horarios, cambios de perfil.

Reglas ejemplo:
- `declared-income-ratio` (25) → sofisticada
- `night-massive-incoming` (15) → sofisticada
- `profile-change-before-withdrawal` (25) → sofisticada

### risk_architecture — Arquitectura de riesgo
Señales compuestas con comandos compensatorios.

Reglas ejemplo:
- `domain-event-compensation` (5) → sin detectedType

## Tipologías existentes (`detectedType`)

| Slug | Descripción |
|------|-------------|
| `structuring` | Fraccionamiento / pitufeo |
| `hub` | Cuenta mula / centro dispersión |
| `pass_through` | Cuenta puente |
| `circular` | Cadena circular BYT |
| `sofisticada` | Patrones compuestos |

## Mapeo pilar → función en engine.ts

| Pilar | Función |
|-------|---------|
| velocity_structuring | `velocityAndStructuringSignals`, `passThroughSignals` (parcial) |
| transaction_graph | `graphSignals`, `baseProfileSignals` (parcial) |
| device_telemetry | `deviceSignals` |
| behavior_anomaly | `behaviorSignals`, `baseProfileSignals` (parcial) |
| risk_architecture | `architectureSignals` |
