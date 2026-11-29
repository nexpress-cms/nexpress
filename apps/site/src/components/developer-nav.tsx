import {
  Bot,
  CodeXml,
  MessagesSquare,
  Plug,
  RotateCcw,
  Server,
  ShieldCheck,
  ShoppingBasket,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { copy } from "@/lib/copy";
import { guideIds, pagePath, type GuideId, type Locale } from "@/lib/locales";

export const guideIcons = {
  build: CodeXml,
  gateway: Plug,
  studio: Bot,
  deploy: Server,
  community: MessagesSquare,
  operator: RotateCcw,
  guardian: ShieldCheck,
  shop: ShoppingBasket,
};

export function DeveloperNav({
  locale,
  current,
}: {
  locale: Locale;
  current: "developers" | GuideId;
}) {
  const t = copy[locale].developers;
  return (
    <aside className="docs-rail">
      <nav aria-label={t.onThisPage}>
        {(["developers", ...guideIds] as const).map((id) => {
          const selected = current === id;
          const Icon = id === "developers" ? Terminal : guideIcons[id];
          return (
            <Link
              key={id}
              href={pagePath(locale, id)}
              className={selected ? "rail-current" : undefined}
              aria-current={selected ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              {id === "developers" ? t.guideTitle : t.guides[id].title}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
