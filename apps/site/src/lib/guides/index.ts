import type { GuideId, Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";
import { build } from "./build";
import { community } from "./community";
import { deploy } from "./deploy";
import { gateway } from "./gateway";
import { guardian } from "./guardian";
import { operator } from "./operator";
import { shop } from "./shop";
import { studio } from "./studio";

const articles = {
  build,
  community,
  gateway,
  guardian,
  operator,
  shop,
  studio,
  deploy,
} satisfies Record<GuideId, Record<Locale, GuideArticle>>;

export function getArticle(locale: Locale, guide: GuideId): GuideArticle {
  return articles[guide][locale];
}
