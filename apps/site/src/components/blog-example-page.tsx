import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogCover } from "./blog-design-preview";
import {
  articleBody,
  articleSlugs,
  blogExamplePath,
  fieldNotes,
  findBlogExample,
  type BlogDesign,
  type BlogView,
} from "@/lib/blog-example";
import { pagePath, type Locale } from "@/lib/locales";
import styles from "./blog-example.module.css";

function resolvePage(parts: string[]) {
  const page = findBlogExample(parts);
  if (!page) notFound();
  return page;
}

export function blogExampleMetadata(locale: Locale, parts: string[]): Metadata {
  const { view, design } = resolvePage(parts);
  const t = fieldNotes[locale];
  const article = view === "home" || view === "tag" ? undefined : t.articles[view];
  const title = article?.title ?? (view === "tag" ? t.tag : t.designs[design]);
  return {
    title: `${title} · ${t.name} | NexPress`,
    description: article?.excerpt ?? t.description,
  };
}

function JournalContent({
  locale,
  design,
  view,
}: {
  locale: Locale;
  design: BlogDesign;
  view: BlogView;
}) {
  const t = fieldNotes[locale];
  if (view === "home")
    return (
      <>
        <h1 className="sr-only">{t.name}</h1>
        <BlogCover locale={locale} design={design} />
      </>
    );
  if (view === "tag")
    return (
      <section className={styles.reading}>
        <a className={styles.journalLink} href={blogExamplePath(locale, design)}>
          {t.name}
        </a>
        <h1>#{t.tag}</h1>
        <p className={styles.deck}>{t.tagIntro}</p>
        <ul className={styles.articleList}>
          {articleSlugs.map((slug) => {
            const article = t.articles[slug];
            return (
              <li key={slug}>
                <time dateTime={article.iso}>{article.date}</time>
                <a href={blogExamplePath(locale, design, slug)}>{article.title}</a>
              </li>
            );
          })}
        </ul>
      </section>
    );

  const article = t.articles[view];
  return (
    <article className={styles.reading}>
      <a className={styles.journalLink} href={blogExamplePath(locale, design)}>
        {t.name}
      </a>
      <h1>{article.title}</h1>
      <p className={styles.dateline}>
        <time dateTime={article.iso}>{article.date}</time> · {article.time} · {article.place}
      </p>
      <p className={styles.deck}>{article.excerpt}</p>
      {articleBody[locale][view].map((paragraph) => (
        <p key={paragraph} className={styles.bodyText}>
          {paragraph}
        </p>
      ))}
      <a className={styles.tagLink} href={blogExamplePath(locale, design, "tag")}>
        #{t.tag}
      </a>
    </article>
  );
}

export function BlogExamplePage({ locale, parts }: { locale: Locale; parts: string[] }) {
  const { design, view } = resolvePage(parts);
  const t = fieldNotes[locale];
  const alternate = locale === "en" ? "ko" : "en";
  return (
    <div className={styles.page} data-design={design}>
      <a className="skip-link" href="#journal">
        {t.skip}
      </a>
      <div className={styles.pageInner}>
        <header className={styles.miniNav}>
          <a href={`${pagePath(locale, "home")}#site-creation`}>{t.back}</a>
          <a href={blogExamplePath(alternate, design, view)} lang={alternate} hrefLang={alternate}>
            {t.language}
          </a>
        </header>
        <main id="journal" tabIndex={-1}>
          <JournalContent locale={locale} design={design} view={view} />
        </main>
        <footer className={styles.foot}>
          <a href={blogExamplePath(locale, design)}>{t.home}</a>
          <a href={blogExamplePath(locale, design, "tag")}>#{t.tag}</a>
        </footer>
      </div>
    </div>
  );
}
