import { ArrowRight, Braces, FileSearch, Plug, Server, Terminal } from "lucide-react";
import Link from "next/link";
import { CommunityFeature } from "@/components/community-feature";
import { CopyButton } from "@/components/copy-button";
import { EditorialFeature } from "@/components/editorial-feature";
import { OperationsFeature } from "@/components/operations-feature";
import { PolicyComparison } from "@/components/policy-comparison";
import { ScrollScene } from "@/components/scroll-scene";
import { ShopPromotionFeature } from "@/components/shop-promotion-feature";
import { SiteCreationFeature } from "@/components/site-creation-feature";
import { SiteFrame } from "@/components/site-frame";
import { WorkflowExample } from "@/components/workflow-example";
import { copy } from "@/lib/copy";
import { articleSlugs, fieldNotes } from "@/lib/blog-example";
import { pagePath, type Locale } from "@/lib/locales";
import { agentPrompts, firstCommand } from "@/lib/quickstart";

const ownershipIcons = { build: Braces, deploy: Server, gateway: Plug };

export function HomePage({ locale }: { locale: Locale }) {
  const { shared, home: t } = copy[locale];
  const quickstart = `${pagePath(locale, "developers")}#quickstart`;
  const clipboard = { copied: shared.copied, failed: shared.clipboardFailed };

  return (
    <SiteFrame locale={locale} page="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <h1 id="hero-title">
              {t.lead} <span>{t.accent}</span>
            </h1>
            <p className="hero-intro">{t.intro}</p>
            <div className="hero-actions">
              <Link className="button primary" href={quickstart}>
                {t.start}
              </Link>
              <a className="button secondary" href="#site-creation">
                {t.seeSites}
              </a>
            </div>
            <div className="terminal-command">
              <Terminal aria-hidden="true" />
              <code>{firstCommand}</code>
              <CopyButton text={firstCommand} label={shared.copyCommand} iconOnly {...clipboard} />
            </div>
          </div>
          <div className="hero-visual">
            <ScrollScene kind="hero" hint={t.scrollHint} />
            <a className="hero-finding" href="#workflow">
              <FileSearch aria-hidden="true" />
              <span>
                <small>{t.heroFinding.source}</small>
                <strong>{t.heroFinding.text}</strong>
                <span>
                  {t.heroFinding.link} <ArrowRight aria-hidden="true" />
                </span>
              </span>
            </a>
          </div>
        </div>
      </section>

      <SiteCreationFeature locale={locale} />
      <EditorialFeature locale={locale} />

      <section id="workflow" aria-labelledby="workflow-title">
        <div className="workflow section">
          <div className="shell workflow-grid">
            <div className="workflow-copy">
              <p className="eyebrow">{t.workflowLabel}</p>
              <h2 id="workflow-title">{t.workflowTitle}</h2>
              <p className="section-intro">{t.workflowIntro}</p>
              <Link className="text-link" href={pagePath(locale, "studio")}>
                {t.studioLink}
              </Link>
              <ScrollScene kind="workflow" />
            </div>
            <WorkflowExample locale={locale} />
          </div>
        </div>
        <PolicyComparison locale={locale} />
        <CommunityFeature locale={locale} />
        <OperationsFeature locale={locale} />
      </section>

      <ShopPromotionFeature locale={locale} />

      <section className="ownership section" aria-labelledby="ownership-title">
        <div className="shell">
          <ul className="stack-strip" role="list">
            {t.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h2 id="ownership-title">{t.ownershipTitle}</h2>
          <ul className="ownership-grid" role="list">
            {t.ownership.map(({ id, title, body, link }) => {
              const Icon = ownershipIcons[id];
              return (
                <li key={id}>
                  <Icon aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{body}</p>
                  {id === "gateway" && (
                    <figure className="gateway-sample">
                      <figcaption>{t.readResult}</figcaption>
                      <ul>
                        {articleSlugs.map((slug) => (
                          <li key={slug}>{fieldNotes[locale].articles[slug].title}</li>
                        ))}
                      </ul>
                    </figure>
                  )}
                  <Link
                    className="text-link"
                    href={pagePath(locale, id) + (id === "gateway" ? "#inspect-site" : "")}
                  >
                    {link}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="prompt-band">
            <div>
              <h3>{t.setupLabel}</h3>
              <p>{t.setupRequest}</p>
            </div>
            <div className="prompt-band-actions">
              <CopyButton text={agentPrompts[locale]} label={shared.copyPrompt} {...clipboard} />
              <Link className="text-link" href={quickstart}>
                {copy[locale].developers.guideTitle}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
