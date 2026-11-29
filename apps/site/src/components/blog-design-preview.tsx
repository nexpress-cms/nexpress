import type { ReactNode } from "react";
import {
  articleSlugs,
  blogExamplePath,
  fieldNotes,
  type BlogDesign,
  type BlogView,
} from "@/lib/blog-example";
import type { Locale } from "@/lib/locales";
import styles from "./blog-example.module.css";

type CoverProps = { locale: Locale; design: BlogDesign };

export function BlogCover({ locale, design, preview = false }: CoverProps & { preview?: boolean }) {
  const t = fieldNotes[locale];
  const feature = t.articles["roof-rain"];
  function link(view: BlogView, text: ReactNode) {
    return preview ? text : <a href={blogExamplePath(locale, design, view)}>{text}</a>;
  }
  // Inline markup allows the same cover to sit inside a design choice button.
  return (
    <span
      className={styles.cover}
      data-design={design}
      data-preview={preview || undefined}
      aria-hidden={preview || undefined}
    >
      <span className={styles.coverInner}>
        <strong className={styles.masthead}>{t.name}</strong>
        {design === "editorial" ? (
          <>
            <span className={styles.feature}>
              <span className={styles.featureBody}>
                <span className={styles.kicker}>{t.feature}</span>
                <strong className={styles.lead}>{link("roof-rain", feature.title)}</strong>
                <span className={styles.excerpt}>{feature.excerpt}</span>
              </span>
              <span className={styles.wave} aria-hidden="true">
                <i />
              </span>
            </span>
            <span className={styles.more}>
              <span>{t.more}</span>
              {link("first-train", t.articles["first-train"].title)}
            </span>
          </>
        ) : design === "notebook" ? (
          <>
            <span className={styles.sectionTitle}>{t.entries}</span>
            {articleSlugs.map((slug) => {
              const article = t.articles[slug];
              return (
                <span key={slug} className={styles.note}>
                  <span className={styles.stamp}>
                    <time dateTime={article.iso}>{article.date}</time>
                    <span>{article.time}</span>
                  </span>
                  <span className={styles.noteText}>
                    <strong>{link(slug, article.title)}</strong>
                    <span>{article.place}</span>
                  </span>
                </span>
              );
            })}
          </>
        ) : (
          <>
            <span className={styles.sectionTitle}>{t.index}</span>
            <span className={styles.tagRow}>
              <strong>{link("tag", `#${t.tag}`)}</strong>
              <span>02</span>
            </span>
            {articleSlugs.map((slug) => (
              <span className={styles.indexRow} key={slug}>
                <strong>{link(slug, t.articles[slug].title)}</strong>
                <small>{t.articles[slug].place}</small>
              </span>
            ))}
          </>
        )}
      </span>
    </span>
  );
}

export function BlogDesignPreview(props: CoverProps) {
  return <BlogCover {...props} preview />;
}
