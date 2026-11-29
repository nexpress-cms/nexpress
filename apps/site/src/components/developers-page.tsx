import {
  ArrowRight,
  CodeXml,
  ExternalLink,
  FileText,
  Plug,
  Sparkles,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { DeveloperNav, guideIcons } from "@/components/developer-nav";
import { ScrollScene } from "@/components/scroll-scene";
import { SiteFrame } from "@/components/site-frame";
import { copy } from "@/lib/copy";
import { guideLinks } from "@/lib/links";
import { guideIds, pagePath, type Locale } from "@/lib/locales";
import { agentPrompts, terminalCommands } from "@/lib/quickstart";

const localSite = "http://localhost:3000";
const localAdmin = `${localSite}/admin`;
const forumTopics = ["boardSettings", "subscriptions", "inquiries"] as const;

export function DevelopersPage({ locale }: { locale: Locale }) {
  const { shared, developers: t } = copy[locale];
  const clipboard = { copied: shared.copied, failed: shared.clipboardFailed };

  return (
    <SiteFrame locale={locale} page="developers">
      <div className="shell developers-grid">
        <DeveloperNav locale={locale} current="developers" />

        <div className="docs-content">
          <section id="quickstart" aria-labelledby="quickstart-title">
            <div className="developers-hero">
              <div>
                <h1 id="quickstart-title">{t.heading}</h1>
                <p className="hero-intro">{t.intro}</p>
              </div>
              <ScrollScene kind="setup" />
            </div>
            <div className="quickstart-grid">
              <aside className="requirements" aria-labelledby="requirements-title">
                <h2 id="requirements-title">{t.requirements}</h2>
                <ul role="list">
                  {t.prerequisites.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>{t.prerequisitesNote}</p>
              </aside>

              <fieldset className="setup-panel">
                <legend className="sr-only">{t.setupFormat}</legend>
                <input
                  className="sr-only"
                  id="setup-agent"
                  type="radio"
                  name="setup-mode"
                  defaultChecked
                />
                <input className="sr-only" id="setup-terminal" type="radio" name="setup-mode" />
                <div className="setup-options">
                  <label htmlFor="setup-agent">
                    <Sparkles aria-hidden="true" />
                    {t.agent}
                  </label>
                  <label htmlFor="setup-terminal">
                    <Terminal aria-hidden="true" />
                    {t.terminal}
                  </label>
                </div>
                <div data-mode="agent" className="setup-content">
                  <p>{t.agentIntro}</p>
                  <blockquote className="prompt-sample">
                    {copy[locale].home.setupRequest}
                  </blockquote>
                  <CopyButton
                    text={agentPrompts[locale]}
                    label={shared.copyPrompt}
                    {...clipboard}
                  />
                  <details className="prompt-details">
                    <summary>{t.fullPrompt}</summary>
                    <pre className="prompt-text">{agentPrompts[locale]}</pre>
                  </details>
                </div>
                <div data-mode="terminal" className="setup-content">
                  <p>{t.terminalIntro}</p>
                  <pre className="command-text" tabIndex={0}>
                    <code>{terminalCommands}</code>
                  </pre>
                  <CopyButton text={terminalCommands} label={shared.copyCommands} {...clipboard} />
                </div>
              </fieldset>
            </div>
            <div className="quickstart-links">
              <a href="#first-draft">
                <FileText aria-hidden="true" />
                {t.finishTitle}
              </a>
              <Link href={pagePath(locale, "build")}>
                <CodeXml aria-hidden="true" />
                {t.guides.build.title}
              </Link>
              <Link href={`${pagePath(locale, "gateway")}#inspect-site`}>
                <Plug aria-hidden="true" />
                {t.firstRead}
              </Link>
            </div>
          </section>

          <section id="first-draft" className="docs-section" aria-labelledby="first-draft-title">
            <h2 id="first-draft-title">{t.finishTitle}</h2>
            <ol className="draft-steps">
              {t.finish.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            <dl className="local-links">
              <div>
                <dt>{t.site}</dt>
                <dd>
                  <a href={localSite}>
                    <code>{localSite}</code>
                  </a>
                </dd>
              </div>
              <div>
                <dt>{t.admin}</dt>
                <dd>
                  <a href={localAdmin}>
                    <code>{localAdmin}</code>
                  </a>
                </dd>
              </div>
            </dl>
            <p className="docs-note">{t.portNote}</p>
          </section>

          <section
            id="troubleshooting"
            className="docs-section troubleshooting"
            aria-labelledby="troubleshooting-title"
          >
            <h2 id="troubleshooting-title">{t.troubleshootingTitle}</h2>
            <p>{t.troubleshooting}</p>
            <a className="text-link" href={guideLinks.troubleshooting}>
              {t.troubleshootingLink}
            </a>
          </section>

          <section id="guides" className="docs-section" aria-labelledby="guides-title">
            <h2 id="guides-title">{t.docsTitle}</h2>
            <p>{t.docsIntro}</p>
            <ul className="guide-grid" role="list">
              {guideIds.map((id) => {
                const Icon = guideIcons[id];
                return (
                  <li
                    key={id}
                    id={id === "build" ? "site-brief" : undefined}
                    className={id === "community" ? "community-guide-entry" : undefined}
                  >
                    <Link href={pagePath(locale, id)}>
                      <Icon aria-hidden="true" />
                      <div>
                        <h3>{t.guides[id].title}</h3>
                        <p>{t.guides[id].body}</p>
                      </div>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    {id === "community" && (
                      <section className="forum-topics" aria-labelledby="forum-topics-title">
                        <h4 id="forum-topics-title">{t.forumTopicsTitle}</h4>
                        <dl>
                          {forumTopics.map((topic) => (
                            <div key={topic}>
                              <dt>
                                <a href={guideLinks[topic]}>
                                  {t.forumTopics[topic].title}
                                  <ExternalLink aria-hidden="true" />
                                </a>
                              </dt>
                              <dd>{t.forumTopics[topic].body}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </SiteFrame>
  );
}
