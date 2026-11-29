export const defaultLocale = "en";

export const locales = {
  en: { name: "English", openGraph: "en_US" },
  ko: { name: "한국어", openGraph: "ko_KR" },
} as const;

export type Locale = keyof typeof locales;
export type LocalizedLocale = Exclude<Locale, typeof defaultLocale>;
export const guideSlugs = {
  build: "site-build",
  gateway: "agent-gateway",
  studio: "agent-studio",
  deploy: "deployment",
  community: "community-operations",
  shop: "shop-operations",
  operator: "operator-recovery",
  guardian: "guardian-login-response",
} as const;
export type GuideId = keyof typeof guideSlugs;
export const guideIds = Object.keys(guideSlugs) as GuideId[];
export type SitePage = "home" | "developers" | GuideId;

export const supportedLocales = Object.keys(locales).filter(isLocale);
export const localizedLocales = supportedLocales.filter(isLocalizedLocale);
export const sitePages: SitePage[] = ["home", "developers", ...guideIds];

function isLocale(value: string): value is Locale {
  return Object.hasOwn(locales, value);
}

export function isLocalizedLocale(value: string): value is LocalizedLocale {
  return value !== defaultLocale && isLocale(value);
}

export function pagePath(locale: Locale, page: SitePage) {
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  if (page === "home") return `${prefix}/`;
  if (page === "developers") return `${prefix}/developers/`;
  return `${prefix}/developers/${guideSlugs[page]}/`;
}
