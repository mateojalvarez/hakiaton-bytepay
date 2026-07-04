"use client";

type NavItem = {
  href: string;
  label: string;
};

type QuickNavProps = {
  items: NavItem[];
};

export function QuickNav({ items }: QuickNavProps) {
  return (
    <nav className="quicknav" aria-label="Navegación rápida">
      {items.map((item) => (
        <a href={item.href} key={item.href}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export const DASHBOARD_NAV: NavItem[] = [
  { href: "#sec-normativa", label: "Normativa" },
  { href: "#sec-carga", label: "Carga" },
  { href: "#sec-historial", label: "Historial" },
  { href: "#sec-mapa", label: "Mapa de riesgo" },
  { href: "#sec-gaps", label: "Señales descartadas" },
  { href: "#sec-datos", label: "Datos personales" },
  { href: "#sec-detalle", label: "Detalle" }
];

export const TYPOLOGY_NAV: NavItem[] = [
  { href: "#sec-builder", label: "Generador" },
  { href: "/", label: "Dashboard" }
];
