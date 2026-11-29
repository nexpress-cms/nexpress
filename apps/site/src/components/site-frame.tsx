import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";
import { copy } from "@/lib/copy";
import { guideLinks, repositoryUrl } from "@/lib/links";
import { locales, pagePath, supportedLocales, type Locale, type SitePage } from "@/lib/locales";

export function SiteDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}

function Wordmark({ locale }: { locale: Locale }) {
  return (
    <Link href={pagePath(locale, "home")} className="wordmark">
      <Image className="brand-mark" src="/icon.png" alt="" width={26} height={26} unoptimized />
      <span>NexPress</span>
    </Link>
  );
}

export function SiteFrame({
  locale,
  page,
  children,
}: {
  locale: Locale;
  page: SitePage;
  children: ReactNode;
}) {
  const t = copy[locale].shared;

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t.skip}
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <Wordmark locale={locale} />
          <nav className="site-nav" aria-label={t.navigation}>
            <Link
              className="nav-product"
              href={pagePath(locale, "home")}
              aria-current={page === "home" ? "page" : undefined}
            >
              {t.product}
            </Link>
            <Link
              href={pagePath(locale, "developers")}
              aria-current={
                page === "home" ? undefined : page === "developers" ? "page" : "location"
              }
            >
              {t.developers}
            </Link>
            <a className="nav-github" href={repositoryUrl}>
              GitHub
            </a>
            <div className="language-links">
              {supportedLocales
                .filter((language) => language !== locale)
                .map((language) => (
                  <Link
                    key={language}
                    href={pagePath(language, page)}
                    hrefLang={language}
                    lang={language}
                  >
                    {locales[language].name}
                  </Link>
                ))}
            </div>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <div>
            <Wordmark locale={locale} />
            <p>{t.footer}</p>
          </div>
          <ul className="footer-links" role="list">
            <li>
              <Link href={pagePath(locale, "developers")}>{t.developers}</Link>
            </li>
            <li>
              <a href={repositoryUrl}>GitHub</a>
            </li>
            <li>
              <a href={guideLinks.releases}>{t.releases}</a>
            </li>
            <li>
              <a href={guideLinks.license}>{t.license}</a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
