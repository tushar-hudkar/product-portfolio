"use client";

import type { LucideIcon } from "../components/icons";
import {
  ArrowRight,
  Clapperboard,
  Wallet,
  Workflow,
  LayoutPanelTop,
  Presentation,
  Download,
  RefreshCw,
  Shirt,
  ShoppingBag,
  Sofa,
  WandSparkles,
} from "../components/icons";
import { Badge, Button, Card, Progress, ScoreRing, type Tone } from "../components/ui";
import { catalogueGaps, projects as sampleProjects, tools, type ProjectStatus, type ToolId } from "../data/sample";
import { useProfile } from "../data/profile";
import { bandOf } from "../data/listing";
import { useStore } from "../store";
import { Spinner } from "../components/controls";

type Props = {
  onOpenListing: () => void;
  onHint: (id: string, label: string) => void;
};

const toolIcon: Record<ToolId, LucideIcon> = {
  lifestyle: Sofa,
  "on-model": Shirt,
  infographics: Presentation,
  videos: Clapperboard,
  "a-plus": LayoutPanelTop,
  retouching: WandSparkles,
};

const typeIcon: Record<string, LucideIcon> = {
  "Amazon Listing": ShoppingBag,
  "Amazon A+": LayoutPanelTop,
  "Lifestyle Images": Sofa,
  Infographics: Presentation,
  "Image Retouching": WandSparkles,
};

const statusBadge: Record<ProjectStatus, { label: string; tone: Tone }> = {
  processing: { label: "Processing", tone: "ai" },
  review: { label: "Ready for review", tone: "info" },
  protouch: { label: "Pro-Touch", tone: "warning" },
  published: { label: "Published", tone: "success" },
};

export function HomeScreen({ onOpenListing, onHint }: Props) {
  const { state } = useStore();
  const { user, workspace, gaps = catalogueGaps, projects = sampleProjects, statusLabels } = useProfile();
  const { catalog, products } = state;
  const bands = { high: 0, mid: 0, low: 0 };
  products.forEach((p) => bands[bandOf(p.score)]++);
  const total = products.length;
  const averageScore = total ? Math.round(products.reduce((a, p) => a + p.score, 0) / total) : 0;
  const needsWork = bands.mid + bands.low;

  return (
    <div className="pm-page pm-home">
      {/* 1 · Welcome and primary actions */}
      <section className="pm-welcome" aria-labelledby="pm-welcome-title">
        <div className="pm-welcome__intro">
          <p className="pm-overline">{workspace.brand}</p>
          <h1 id="pm-welcome-title" className="pm-title-lg">
            Welcome back, {user.firstName}
          </h1>
          <p className="pm-body">
            {catalog === "ready"
              ? `${total} listings synced from Seller Central. ${needsWork} could score higher.`
              : catalog === "importing"
                ? "Importing your Amazon catalogue and calculating listing scores…"
                : "Import your Amazon catalogue to see how every listing scores, then improve them in bulk."}
          </p>
        </div>

        <div className="pm-quick">
          <button className="pm-quick__item is-primary" onClick={onOpenListing}>
            <span className="pm-quick__icon">
              <ShoppingBag aria-hidden="true" />
            </span>
            <span className="pm-quick__text">
              <span className="pm-quick__title">Create Amazon listings</span>
              <span className="pm-quick__desc">Import from Seller Central or upload in bulk</span>
            </span>
            <ArrowRight className="pm-quick__arrow" aria-hidden="true" />
          </button>
          {/* Was "Generate product images" (the same tools are in the sidebar). The custom-workflow offer moved here
              from the sidebar foot, so it's seen where work starts (2026-12-07). */}
          <button className="pm-quick__item" onClick={() => onHint("custom-workflow", "Custom workflows")}>
            <span className="pm-quick__icon">
              <Workflow aria-hidden="true" />
            </span>
            <span className="pm-quick__text">
              <span className="pm-quick__title">Want a custom workflow?</span>
              <span className="pm-quick__desc">Automate and scale with experts</span>
            </span>
            <ArrowRight className="pm-quick__arrow" aria-hidden="true" />
          </button>
          <button className="pm-quick__item" onClick={() => onHint("a-plus", "Amazon A+")}>
            <span className="pm-quick__icon">
              <LayoutPanelTop aria-hidden="true" />
            </span>
            <span className="pm-quick__text">
              <span className="pm-quick__title">Create A+ content</span>
              <span className="pm-quick__desc">Basic and premium modules, on brand</span>
            </span>
            <ArrowRight className="pm-quick__arrow" aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="pm-home__row">
        {/* 2 · Catalogue health */}
        <Card className="pm-health" aria-labelledby="pm-health-title">
          <div className="pm-card__head">
            <h2 id="pm-health-title" className="pm-title-md">
              Catalogue health
            </h2>
            {catalog === "ready" && (
              <span className="pm-caption pm-inline-icon">
                <RefreshCw aria-hidden="true" /> Synced just now
              </span>
            )}
          </div>
          {catalog !== "ready" ? (
            <div className="pm-card__body pm-health__empty">
              <span className="pm-health__emptyicon">{catalog === "importing" ? <Spinner size={22} /> : <Download aria-hidden="true" />}</span>
              <p className="pm-title-sm">{catalog === "importing" ? "Calculating listing scores…" : "No catalogue yet"}</p>
              <p className="pm-caption">
                {catalog === "importing"
                  ? "This takes a moment. You can keep working."
                  : "Connect Seller Central to score every listing and see what holds it back."}
              </p>
              <Button variant="primary" className="pm-health__cta" onClick={onOpenListing} iconAfter={<ArrowRight aria-hidden="true" />}>
                {catalog === "importing" ? "View progress" : "Import from Amazon"}
              </Button>
            </div>
          ) : (
          <div className="pm-card__body">
            <div className="pm-health__summary">
              <ScoreRing value={averageScore} size={104} stroke={9} caption="avg. score" />
              <div className="pm-health__bands">
                <div className="pm-bandbar" aria-hidden="true">
                  <span className="is-high" style={{ flex: bands.high }} />
                  <span className="is-mid" style={{ flex: bands.mid }} />
                  <span className="is-low" style={{ flex: bands.low }} />
                </div>
                <ul className="pm-legend">
                  <li>
                    <span className="pm-legend__dot is-high" />
                    High <span className="pm-caption">71–100</span>
                    <strong>{bands.high}</strong>
                  </li>
                  <li>
                    <span className="pm-legend__dot is-mid" />
                    Medium <span className="pm-caption">31–70</span>
                    <strong>{bands.mid}</strong>
                  </li>
                  <li>
                    <span className="pm-legend__dot is-low" />
                    Low <span className="pm-caption">0–30</span>
                    <strong>{bands.low}</strong>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pm-health__gaps">
              <p className="pm-overline">Biggest gaps</p>
              <ul>
                {gaps.map((g) => (
                  <li key={g.label}>
                    <span>{g.label}</span>
                    <span className="pm-health__count">{g.count} listings</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button variant="ai" className="pm-health__cta" onClick={onOpenListing} iconAfter={<ArrowRight aria-hidden="true" />}>
              Improve {needsWork} listings in bulk
            </Button>
          </div>
          )}
        </Card>

        {/* 3 · Recent projects */}
        <Card className="pm-projects" aria-labelledby="pm-projects-title">
          <div className="pm-card__head">
            <h2 id="pm-projects-title" className="pm-title-md">
              Recent projects
            </h2>
            <Button variant="ghost" size="sm" onClick={() => onHint("projects", "Projects")} iconAfter={<ArrowRight aria-hidden="true" />}>
              View all
            </Button>
          </div>
          <ul className="pm-projects__list">
            {projects.map((p) => {
              const Icon = typeIcon[p.type] ?? ShoppingBag;
              const s = { ...statusBadge[p.status], label: statusLabels?.[p.status] ?? statusBadge[p.status].label };
              return (
                <li key={p.id}>
                  <button className="pm-project" onClick={() => onHint("project", p.name)}>
                    <span className="pm-project__icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="pm-project__main">
                      <span className="pm-project__name">{p.name}</span>
                      <span className="pm-caption">
                        {p.type} · {p.products} products
                      </span>
                    </span>
                    <span className="pm-project__status">
                      {p.status === "processing" && p.progress != null ? (
                        <span className="pm-project__progress">
                          <Progress value={p.progress} label={`${p.name}: ${p.progress}% done`} />
                          <span className="pm-caption">{p.progress}%</span>
                        </span>
                      ) : (
                        p.status === "protouch" ? (
                          // Our team's work gets the neutral Pro badge, the same as on the listings page
                          <span className="pm-badge pmb-badge--pro">
                            <span className="pm-badge__dot" aria-hidden="true" />
                            {s.label}
                          </span>
                        ) : (
                          <Badge tone={s.tone} dot>
                            {s.label}
                          </Badge>
                        )
                      )}
                    </span>
                    <span className="pm-caption pm-project__time">{p.updated}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {/* 4 · AI tools */}
      <section className="pm-tools" aria-labelledby="pm-tools-title">
        <div className="pm-section-head">
          <div>
            <h2 id="pm-tools-title" className="pm-title-md">
              AI tools
            </h2>
            <p className="pm-caption">Create on-brand visuals for any marketplace</p>
          </div>
        </div>
        <ul className="pm-tools__grid">
          {tools.map((t) => {
            const Icon = toolIcon[t.id];
            return (
              <li key={t.id}>
                <button className="pm-tool" onClick={() => onHint(t.id, t.name)}>
                  <span className={`pm-tool__preview is-${t.id}`} aria-hidden="true">
                    <span className="pm-tool__glyph">
                      <Icon />
                    </span>
                  </span>
                  <span className="pm-tool__body">
                    <span className="pm-title-sm">{t.name}</span>
                    <span className="pm-caption">{t.description}</span>
                    <span className="pm-tool__cost">
                      <Wallet aria-hidden="true" /> From {t.credits} {t.credits === 1 ? "credit" : "credits"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
