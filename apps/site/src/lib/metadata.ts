import { type Metadata } from "next";
import { copy } from "@/lib/copy";
import { getArticle } from "@/lib/guides";
import {
  defaultLocale,
  locales,
  pagePath,
  supportedLocales,
  type Locale,
  type SitePage,
} from "@/lib/locales";

export function officialOrigin() {
  const configured = process.env.NP_OFFICIAL_SITE_URL;
  if (!configured) return undefined;

  const url = new URL(configured);
  if (url.protocol !== "https:" || url.href !== `${url.origin}/`) {
    throw new Error(
      "NP_OFFICIAL_SITE_URL must be an HTTPS origin without a path, credentials, or query.",
    );
  }

  return url.origin;
}

export function alternateUrls(origin: string, page: SitePage) {
  return Object.fromEntries([
    ["x-default", new URL(pagePath(defaultLocale, page), origin).href],
    ...supportedLocales.map((locale) => [locale, new URL(pagePath(locale, page), origin).href]),
  ]);
}

export function pageMetadata(locale: Locale, page: SitePage): Metadata {
  const { title: pageTitle, description } =
    page === "home" || page === "developers" ? copy[locale][page] : getArticle(locale, page);
  const origin = officialOrigin();
  const canonical = origin ? new URL(pagePath(locale, page), origin).href : undefined;
  const title = `${pageTitle} | NexPress`;

  return {
    title,
    description,
    alternates: origin ? { canonical, languages: alternateUrls(origin, page) } : undefined,
    openGraph: {
      type: "website",
      siteName: "NexPress",
      title,
      description,
      url: canonical,
      locale: locales[locale].openGraph,
      alternateLocale: supportedLocales
        .filter((language) => language !== locale)
        .map((language) => locales[language].openGraph),
    },
  };
}
