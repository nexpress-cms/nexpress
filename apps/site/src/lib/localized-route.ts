import { notFound } from "next/navigation";
import { guideIds, guideSlugs, isLocalizedLocale } from "@/lib/locales";

export type LocalizedParams = Promise<{ locale: string }>;

export function guideParams() {
  return guideIds.map((guide) => ({ guide: guideSlugs[guide] }));
}

export function guideFromSlug(slug: string) {
  const guide = guideIds.find((id) => guideSlugs[id] === slug);
  if (!guide) notFound();
  return guide;
}

export async function getLocalizedLocale(params: LocalizedParams) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return locale;
}
