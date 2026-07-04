import Link from "next/link";
import { BrandRow } from "@/components/BrandRow";
import { HeroMedia } from "@/components/HeroMedia";
import { CustomTypologiesPanel } from "@/components/CustomTypologiesPanel";
import { Dashboard } from "@/components/Dashboard";
import { DashboardFooter } from "@/components/DashboardFooter";
import { DataTreatmentSection } from "@/components/DataTreatmentSection";
import { DatasetHistoryPanel } from "@/components/DatasetHistoryPanel";
import { GlossarySection } from "@/components/GlossarySection";
import { NormativaLogPanel } from "@/components/NormativaLogPanel";
import { DASHBOARD_NAV, QuickNav } from "@/components/QuickNav";
import { ScoreExplorer } from "@/components/ScoreExplorer";
import { SignalGapsSection } from "@/components/SignalGapsSection";
import { UploadPanel } from "@/components/UploadPanel";
import { classifyEbr, ebrSegmentLabel } from "@/lib/detection/ebr";
import { prisma } from "@/lib/db";
import { getAccountLookup, getDatasetId } from "@/lib/queries";
import type { DashboardCase } from "@/components/Dashboard";
import type { CustomTypologyView } from "@/lib/typologies/types";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{ datasetId?: string }>;
};

async function getCustomTypologies(): Promise<CustomTypologyView[]> {
  const rows = await prisma.investigationTypology.findMany({
    orderBy: { createdAt: "desc" }
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    pillar: row.pillar,
    pillarLabel: row.pillarLabel,
    status: row.status,
    createdAt: row.createdAt.toISOString()
  }));
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const customTypologies = await getCustomTypologies();
  const datasetId = await getDatasetId(params.datasetId ?? null);

  if (!datasetId) {
    return (
      <main className="wrap">
        <QuickNav items={DASHBOARD_NAV} />
        <header className="hero">
          <BrandRow />
          <div className="hero-grid">
            <div className="hero-text">
              <h1>
                Cinco formas de <em>disfrazar</em>
                <br />
                una cuenta mula.
              </h1>
              <p className="sub">
                La muestra trae cuentas con tipologías reales de lavado (pass-through, structuring, hub,
                circular y sofisticada). Un único umbral de ingreso vs. contrapartes ya no alcanza — este
                radar combina señales conductuales en un score ponderado y explicable.
              </p>
              <Link className="btn ghost" href="/tipologias/nueva" style={{ alignSelf: "flex-start" }}>
                Nueva tipología de investigación
              </Link>
            </div>
            <HeroMedia />
          </div>
        </header>

        <section className="section" id="sec-normativa">
          <div className="section-head">
            <h2>Actualización normativa</h2>
            <div className="note">
              El sistema no puede monitorear leyes en vivo automáticamente. Esta sección deja atajos de
              búsqueda y una bitácora para registrar cada verificación del equipo.
            </div>
          </div>
          <NormativaLogPanel />
        </section>

        <section className="section" id="sec-carga">
          <div className="section-head">
            <h2>Cargar nueva semana</h2>
            <div className="note">
              Subí el workbook xlsx de Bytepay (5 hojas). Cada carga crea un dataset independiente que podés
              revisar en el historial.
            </div>
          </div>
          <UploadPanel />
        </section>

        <CustomTypologiesPanel typologies={customTypologies} />
        <GlossarySection customTypologies={customTypologies} />
        <DashboardFooter />
      </main>
    );
  }

  const dataset = await prisma.dataset.findUnique({ where: { id: datasetId } });
  if (!dataset) {
    return (
      <main className="wrap">
        <div className="card">Dataset no encontrado.</div>
      </main>
    );
  }

  const cases = await prisma.case.findMany({
    where: { datasetId: dataset.id },
    include: {
      _count: { select: { alerts: true, events: true } }
    },
    orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }]
  });
  const accountLookup = await getAccountLookup(dataset.id, cases.map((caseItem) => caseItem.accountId));
  const viewCases: DashboardCase[] = cases.map((caseItem) => {
    const account = accountLookup.get(caseItem.accountId);
    const ebr = account ? classifyEbr(account.montoIngresado30d) : null;

    return {
      id: caseItem.id,
      accountId: caseItem.accountId,
      status: caseItem.status,
      decision: caseItem.decision,
      assignee: caseItem.assignee,
      riskScore: caseItem.riskScore,
      detectedTypes: caseItem.detectedTypes,
      suggestedActions: caseItem.suggestedActions,
      createdAt: caseItem.createdAt.toISOString(),
      account: account
        ? {
            titular: account.titular,
            categoriaDeclarada: account.categoriaDeclarada,
            montoIngresado30d: account.montoIngresado30d,
            montoEgresado30d: account.montoEgresado30d,
            ratioIngresoDeclarado: account.ratioIngresoDeclarado,
            ratioMontoVsBase: account.ratioMontoVsBase,
            tipoMula: account.tipoMula,
            ebrSegmentLabel: ebr ? ebrSegmentLabel(ebr.segment) : "DDS",
            needsReprofile: ebr?.needsReprofile ?? false
          }
        : null,
      _count: caseItem._count
    };
  });

  return (
    <main className="wrap">
      <QuickNav items={DASHBOARD_NAV} />

      <header className="hero">
        <BrandRow />
        <div className="hero-grid">
          <div className="hero-text">
            <h1>
              Radar de alertas antifraude <em style={{ color: "var(--gold)", fontStyle: "italic" }}>accionable</em>
            </h1>
            <p className="sub">
              Motor desacoplado de Riesgo y Fraude: ingiere eventos transaccionales, calcula señales
              explicables y abre casos para que los agentes puedan revisar, comentar, decidir y exportar.
            </p>
            <Link className="btn ghost" href="/tipologias/nueva" style={{ alignSelf: "flex-start" }}>
              Nueva tipología de investigación
            </Link>
          </div>
          <HeroMedia />
        </div>
      </header>

      <section className="section" id="sec-normativa">
        <div className="section-head">
          <h2>Actualización normativa</h2>
          <div className="note">
            Atajos de búsqueda y bitácora compartida para registrar cada verificación normativa del equipo.
          </div>
        </div>
        <NormativaLogPanel />
      </section>

      <section className="section" id="sec-carga">
        <div className="section-head">
          <h2>Cargar nueva semana</h2>
          <div className="note">
            Cada carga crea un nuevo dataset. No subas datos reales de usuarios, solo la muestra o datos
            simulados para la demo.
          </div>
        </div>
        <UploadPanel />
      </section>

      <section className="section" id="sec-historial">
        <div className="section-head">
          <h2>Historial de semanas</h2>
          <div className="note">Elegí una semana puntual o compará la tendencia de casos entre cargas.</div>
        </div>
        <DatasetHistoryPanel currentDatasetId={dataset.id} />
      </section>

      <section className="section" id="sec-mapa">
        <div className="section-head">
          <h2>
            Distribución del score de riesgo — <span style={{ color: "var(--gold)" }}>{dataset.label}</span>
          </h2>
          <div className="note">
            Cada punto es una cuenta ubicada según su score compuesto (0–100). La línea marca el umbral de
            alerta actual.
          </div>
        </div>
        <ScoreExplorer datasetId={dataset.id} datasetLabel={dataset.label} />
      </section>

      <SignalGapsSection />
      <DataTreatmentSection />

      <Dashboard
        dataset={{
          id: dataset.id,
          label: dataset.label,
          accountCount: dataset.accountCount,
          transactionCount: dataset.transactionCount,
          sessionCount: dataset.sessionCount,
          profileChangeCount: dataset.profileChangeCount,
          createdAt: dataset.createdAt.toISOString()
        }}
        cases={viewCases}
      />

      <CustomTypologiesPanel typologies={customTypologies} />
      <GlossarySection customTypologies={customTypologies} />
      <DashboardFooter />
    </main>
  );
}
