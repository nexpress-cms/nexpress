import { ArrowRight, Check, ExternalLink } from "lucide-react";
import Link from "next/link";
import { BuildDirections } from "@/components/build-directions";
import { DeveloperNav } from "@/components/developer-nav";
import { AgentHandoff, GuideCommand } from "@/components/guide-blocks";
import { ScrollScene } from "@/components/scroll-scene";
import { ShopSaleStory } from "@/components/shop-sale-story";
import { SiteFrame } from "@/components/site-frame";
import { copy } from "@/lib/copy";
import { getArticle } from "@/lib/guides";
import { guideLinks } from "@/lib/links";
import { pagePath, type GuideId, type Locale } from "@/lib/locales";

const illustrations = {
  build: "setup",
  gateway: "gateway",
  studio: "workflow",
  deploy: "deploy",
  community: "community",
  operator: "operator",
  guardian: "guardian",
  shop: "shop",
} as const;
const nextGuide = {
  build: "gateway",
  gateway: "studio",
  studio: "community",
  deploy: "studio",
  community: "shop",
  shop: "operator",
  operator: "guardian",
  guardian: "deploy",
} as const;

function inlineCode(text: string) {
  return text
    .split(/(`[^`]+`)/g)
    .map((part, index) =>
      part.startsWith("`") ? <code key={index}>{part.slice(1, -1)}</code> : part,
    );
}

export function GuidePage({ locale, guide }: { locale: Locale; guide: GuideId }) {
  const article = getArticle(locale, guide);
  const t = copy[locale].developers;
  const next = nextGuide[guide];
  return (
    <SiteFrame locale={locale} page={guide}>
      <div className="shell developers-grid">
        <DeveloperNav locale={locale} current={guide} />
        <article className="docs-content detail-guide" aria-labelledby="guide-title">
          <header className="guide-hero">
            <div>
              <h1 id="guide-title">{article.title}</h1>
              <p className="hero-intro">{article.description}</p>
            </div>
            <ScrollScene kind={illustrations[guide]} />
          </header>
          {article.decisionPaths && (
            <section className="moderation-paths" aria-labelledby="moderation-paths-title">
              <h2 id="moderation-paths-title">{t.approvalHeading}</h2>
              <div>
                {article.decisionPaths.map((path) => (
                  <section key={path.sectionId}>
                    <h3>{path.title}</h3>
                    <p>{inlineCode(path.body)}</p>
                    <a className="text-link" href={`#${path.sectionId}`}>
                      {path.link}
                    </a>
                  </section>
                ))}
              </div>
            </section>
          )}
          <div className="guide-columns">
            <nav className="guide-contents" aria-label={t.contents}>
              <h2>{t.contents}</h2>
              <ul>
                {article.sections.map(({ id, title }) => (
                  <li key={id}>
                    <a href={`#${id}`}>{title}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="guide-prose">
              <div className="guide-prerequisite">
                <h2>{t.beforeYouStart}</h2>
                <p>{inlineCode(article.prerequisite)}</p>
                {guide === "community" && (
                  <a className="text-link" href={`${guideLinks.community}#automatic-quarantine`}>
                    {t.moderationSetup}
                  </a>
                )}
                {guide === "shop" && (
                  <a className="text-link" href={guideLinks.staffSession}>
                    {t.shopSession}
                  </a>
                )}
              </div>
              <AgentHandoff
                locale={locale}
                prompt={article.prompt}
                label={guide === "studio" ? t.publisherGoal : undefined}
              />
              {article.sections.map(
                ({
                  id,
                  title,
                  paragraphs,
                  steps,
                  code,
                  check,
                  example,
                  prompt,
                  table,
                  reference,
                }) => (
                  <section
                    key={id}
                    id={id}
                    className="guide-section"
                    aria-labelledby={`${id}-title`}
                  >
                    <h2 id={`${id}-title`}>{title}</h2>
                    {example === "shop-sale" && <ShopSaleStory locale={locale} />}
                    {paragraphs?.map((paragraph) => (
                      <p key={paragraph}>{inlineCode(paragraph)}</p>
                    ))}
                    {example === "build-directions" && <BuildDirections locale={locale} />}
                    {code && <GuideCommand locale={locale} {...code} />}
                    {steps && (
                      <ol className="draft-steps">
                        {steps.map((step) => (
                          <li key={step}>{inlineCode(step)}</li>
                        ))}
                      </ol>
                    )}
                    {prompt && <AgentHandoff locale={locale} prompt={prompt} />}
                    {table && (
                      <table className="guide-table">
                        <caption>{table.caption}</caption>
                        <thead>
                          <tr>
                            {table.headers.map((label) => (
                              <th key={label} scope="col">
                                {label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.map(([label, ...values]) => (
                            <tr key={label}>
                              <th scope="row">{label}</th>
                              {values.map((value, index) => (
                                <td key={table.headers[index + 1]}>{value}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {reference && (
                      <a className="text-link" href={reference.href} download={reference.download}>
                        {reference.label}
                      </a>
                    )}
                    {check && (
                      <p className="guide-check">
                        <Check aria-hidden="true" />
                        <span>
                          <strong>{t.verifyStep}</strong> {inlineCode(check)}
                        </span>
                      </p>
                    )}
                  </section>
                ),
              )}
              <footer className="guide-footer">
                <Link href={pagePath(locale, next)}>
                  <span>{t.continueWith}</span>
                  <strong>{t.guides[next].title}</strong>
                  <ArrowRight aria-hidden="true" />
                </Link>
                <a className="text-link" href={guideLinks[guide]}>
                  {t.source} <ExternalLink aria-hidden="true" />
                </a>
              </footer>
            </div>
          </div>
        </article>
      </div>
    </SiteFrame>
  );
}
