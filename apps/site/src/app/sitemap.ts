import { type MetadataRoute } from "next";
import { pagePath, sitePages, supportedLocales } from "@/lib/locales";
import { alternateUrls, officialOrigin } from "@/lib/metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = officialOrigin();
  if (!origin) return [];

  return sitePages.flatMap((page) => {
    const languages = alternateUrls(origin, page);
    return supportedLocales.map((locale) => ({
      url: new URL(pagePath(locale, page), origin).href,
      alternates: { languages },
    }));
  });
}
