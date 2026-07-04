import Link from "next/link";
import { BrandRow } from "@/components/BrandRow";
import { HeroMedia } from "@/components/HeroMedia";
import { QuickNav, TYPOLOGY_NAV } from "@/components/QuickNav";
import { TypologyBuilder } from "@/components/TypologyBuilder";

export const dynamic = "force-dynamic";

export default function NewTypologyPage() {
  return (
    <main className="wrap">
      <QuickNav items={TYPOLOGY_NAV} />
      <header className="hero">
        <BrandRow />
        <div className="hero-grid">
          <div className="hero-text">
            <h1>Nueva tipología de investigación</h1>
            <p className="sub">
              Describí un patrón sospechoso en lenguaje natural. El sistema clasificará la tipología y
              el pilar de detección correspondiente. Tras tu confirmación, quedará pendiente de
              aprobación antes de integrarse al motor.
            </p>
            <Link className="btn ghost" href="/" style={{ alignSelf: "flex-start" }}>
              ← Volver al dashboard
            </Link>
          </div>
          <HeroMedia caption="Tipologías custom · investigación asistida por IA" />
        </div>
      </header>

      <section className="section" id="sec-builder">
        <TypologyBuilder />
      </section>
    </main>
  );
}
