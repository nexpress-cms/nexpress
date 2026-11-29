import { type ReactNode } from "react";
import { SiteDocument } from "@/components/site-frame";
import { localizedLocales } from "@/lib/locales";
import { getLocalizedLocale, type LocalizedParams } from "@/lib/localized-route";
import "../site.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export default async function LocalizedLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: LocalizedParams;
}) {
  const locale = await getLocalizedLocale(params);
  return <SiteDocument locale={locale}>{children}</SiteDocument>;
}
