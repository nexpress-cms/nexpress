import Link from "next/link";
import { pagePath, type Locale } from "@/lib/locales";
import { ShopSaleStory } from "./shop-sale-story";
import styles from "./shop-promotion-feature.module.css";

const promotion = {
  en: {
    eyebrow: "Shop operations",
    title: "Give your agent a sale brief. Review the discount it drafts.",
    intro:
      "Ask for 10% off the blue mug this weekend. Codex checks the catalog and saves a rule for that mug alone. The store operator reviews the dates and rate, publishes the rule, then checks a cart with both mug colors.",
    guide: "Follow the sale from brief to cart",
  },
  ko: {
    eyebrow: "쇼핑몰 운영",
    title: "기획전을 맡기면 에이전트가 할인안을 준비합니다.",
    intro:
      "“파란 머그만 주말에 10% 할인해 줘.” Codex가 상품 목록에서 파란 머그를 찾아 할인 초안을 저장합니다. 운영자는 기간과 할인율을 확인해 발행하고, 두 색상을 함께 담은 장바구니에서 적용 결과를 확인합니다.",
    guide: "기획전 요청부터 장바구니 검증까지 보기",
  },
};

export function ShopPromotionFeature({ locale }: { locale: Locale }) {
  const t = promotion[locale];
  return (
    <section
      id="shop-operations"
      className={`section ${styles.section}`}
      aria-labelledby="shop-operations-title"
    >
      <div className={`shell ${styles.layout}`}>
        <header>
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 id="shop-operations-title">{t.title}</h2>
          <p className="section-intro">{t.intro}</p>
          <Link className={`text-link ${styles.guide}`} href={pagePath(locale, "shop")}>
            {t.guide}
          </Link>
        </header>
        <ShopSaleStory locale={locale} />
      </div>
    </section>
  );
}
