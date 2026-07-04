# Ejemplos de prompts NL → tipología

## Ejemplo 1 — Pass-through rápido

**Prompt:**
> Cuentas que reciben transferencias de muchos CUIT distintos y las reenvían en menos de 1 hora, manteniendo saldo neto cercano a cero.

**Esperado:**
- Pilar: `velocity_structuring` o `transaction_graph`
- Slug: `reenvio_rapido_multi_cuit` (variante)
- Similar a: `pass_through` o `hub`
- Weight sugerido: 20–25

---

## Ejemplo 2 — Retiro post-ingreso

**Prompt:**
> Usuario recibe un ingreso grande y retira el 95% en los siguientes 30 minutos, sin historial previo de ese monto.

**Esperado:**
- Pilar: `velocity_structuring` o `behavior_anomaly`
- Slug: `retiro_express_post_ingreso`
- Similar a: `pass_through`
- Acciones: HoldTransaction, FreezeAccount

---

## Ejemplo 3 — Device compartido + VPN

**Prompt:**
> Varias cuentas nuevas operan desde el mismo celular y siempre conectan por VPN o datacenter.

**Esperado:**
- Pilar: `device_telemetry`
- Slug: `device_compartido_vpn`
- Similar a: combinación de `shared-device` + `anonymous-network`
- Weight: 25–30

---

## Ejemplo 4 — Cambio perfil + retiro

**Prompt:**
> Cambian el email o teléfono y en menos de una hora intentan retirar todo el saldo.

**Esperado:**
- Pilar: `behavior_anomaly`
- Slug: ya cubierto por `profile-change-before-withdrawal`
- Similar to: regla existente — proponer variante solo si hay matices distintos

---

## Ejemplo 5 — Hub súbito

**Prompt:**
> Cuenta dormida que de repente recibe fondos de más de 15 contrapartes distintas en 48 horas.

**Esperado:**
- Pilar: `transaction_graph`
- Slug: similar a `sudden-hub`
- Similar to: `hub`
