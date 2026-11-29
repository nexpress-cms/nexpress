import {
  ArrowRight,
  Store,
  Check,
  Coffee,
  FileCheck2,
  FilePenLine,
  MessageSquareText,
  ScanSearch,
  ShoppingBasket,
  UserCheck,
} from "lucide-react";
import receipt from "../../public/examples/weekend-sale.json";
import type { Locale } from "@/lib/locales";
import { StoryPlayback } from "./story-playback";
import { StoryMessage, StoryPanel } from "./story-panel";
import styles from "./shop-sale-story.module.css";

const copy = {
  en: {
    title: "Test store replay",
    stages: "Weekend sale walkthrough",
    play: "Play walkthrough",
    pause: "Pause walkthrough",
    replay: "Replay walkthrough",
    tabs: ["Brief", "Catalog", "Draft", "Publish", "Cart"],
    toAgent: "Store operator → Codex",
    compose: "Message your agent",
    sent: "Sent to Codex",
    request:
      "Take 10% off the blue mug this weekend. Keep the red mug at full price. Save a draft for me to review.",
    editor: "Codex · Editor account",
    find: "Find the eligible product",
    blue: "Blue mug",
    red: "Red mug",
    selected: "Selected",
    excluded: "Excluded",
    write: "Create the discount draft",
    saved: "Draft saved",
    draft: "Draft",
    target: "Product",
    rule: "Discount",
    automatic: "10% · Automatic",
    schedule: "Sale window · Seoul",
    operator: "Separate operator account",
    review: "Review and publish",
    reviewed: "Product, rate and dates checked",
    published: "Published",
    guest: "Guest cart · No coupon",
    verify: "See the discount in the cart",
    deduction: "Blue mug discount",
    total: "Cart total",
    before: "Before publication",
  },
  ko: {
    title: "테스트 매장 다시보기",
    stages: "주말 기획전 진행 단계",
    play: "재생",
    pause: "일시정지",
    replay: "처음부터 다시 보기",
    tabs: ["요청", "상품", "초안", "발행", "장바구니"],
    toAgent: "매장 운영자 → Codex",
    compose: "에이전트에게 요청하기",
    sent: "Codex에 전송됨",
    request:
      "이번 주말에 파란 머그만 10% 할인해 줘. 빨간 머그는 정상가로 두고, 내가 검토할 수 있게 초안으로 저장해 줘.",
    editor: "Codex · 편집자 계정",
    find: "할인할 상품 찾기",
    blue: "파란 머그",
    red: "빨간 머그",
    selected: "선택",
    excluded: "제외",
    write: "할인 초안 작성하기",
    saved: "초안 저장됨",
    draft: "초안",
    target: "대상 상품",
    rule: "할인 조건",
    automatic: "10% · 자동 적용",
    schedule: "행사 기간 · 서울",
    operator: "별도 운영자 계정",
    review: "조건을 검토하고 발행하기",
    reviewed: "상품·할인율·기간 확인",
    published: "발행 완료",
    guest: "비회원 장바구니 · 쿠폰 없음",
    verify: "장바구니 할인 확인",
    deduction: "파란 머그 할인",
    total: "상품 합계",
    before: "발행 전",
  },
};

export function ShopSaleStory({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const language = locale === "ko" ? "ko-KR" : "en-GB";
  const won = new Intl.NumberFormat(language, {
    style: "currency",
    currency: "KRW",
    currencyDisplay: "narrowSymbol",
  });
  const time = new Intl.DateTimeFormat(language, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Seoul",
  });
  const bluePrice = won.format(receipt.publishedBlue.totals[0].subtotalMinor);
  const redPrice = won.format(receipt.publishedRed.totals[0].subtotalMinor);
  const mixed = receipt.publishedMixed.totals[0];
  const panels = [
    <StoryPanel key="brief" icon={MessageSquareText} actor={t.toAgent} title={t.compose}>
      <StoryMessage message={t.request} sent={t.sent} />
    </StoryPanel>,
    <StoryPanel key="catalog" icon={ScanSearch} actor={t.editor} title={t.find}>
      <div className={styles.catalog}>
        {[
          [t.blue, bluePrice, t.selected],
          [t.red, redPrice, t.excluded],
        ].map(([name, price, match], i) => (
          <div key={name} className={styles.product} data-eligible={i === 0}>
            <span className={styles.swatch}>
              <Coffee aria-hidden="true" />
            </span>
            <div>
              <strong>{name}</strong>
              <small>{price}</small>
            </div>
            <span className={styles.match}>
              {i === 0 && <Check aria-hidden="true" />}
              {match}
            </span>
          </div>
        ))}
      </div>
    </StoryPanel>,
    <StoryPanel key="draft" icon={FilePenLine} actor={t.editor} title={t.write}>
      <div className={styles.document}>
        <div className={styles.docName}>
          <strong>{receipt.draft.name}</strong>
          <span className={styles.badge}>{t.saved}</span>
        </div>
        <dl className={styles.fields}>
          <div>
            <dt>{t.target}</dt>
            <dd>{t.blue}</dd>
          </div>
          <div>
            <dt>{t.rule}</dt>
            <dd>{t.automatic}</dd>
          </div>
          <div>
            <dt>{t.schedule}</dt>
            <dd>
              <time dateTime={receipt.draft.start}>
                {time.format(new Date(receipt.draft.start))}
              </time>{" "}
              – <time dateTime={receipt.draft.end}>{time.format(new Date(receipt.draft.end))}</time>
            </dd>
          </div>
        </dl>
      </div>
    </StoryPanel>,
    <StoryPanel key="publish" icon={UserCheck} actor={t.operator} title={t.review}>
      <div className={styles.review}>
        <strong>{receipt.draft.name}</strong>
        <div className={styles.reviewCheck}>
          <FileCheck2 aria-hidden="true" />
          {t.reviewed}
        </div>
        <div className={styles.statusChange}>
          <span className={styles.badge}>{t.draft}</span>
          <ArrowRight aria-hidden="true" />
          <strong className={styles.published}>
            <Check aria-hidden="true" />
            {t.published}
          </strong>
        </div>
      </div>
    </StoryPanel>,
    <StoryPanel key="cart" icon={ShoppingBasket} actor={t.guest} title={t.verify}>
      <dl className={styles.receipt}>
        <div>
          <dt>{t.blue}</dt>
          <dd>{bluePrice}</dd>
        </div>
        <div>
          <dt>{t.red}</dt>
          <dd>{redPrice}</dd>
        </div>
        <div className={styles.deduction}>
          <dt>{t.deduction}</dt>
          <dd>{won.format(-mixed.discountMinor)}</dd>
        </div>
        <div className={styles.total}>
          <dt>{t.total}</dt>
          <dd>
            <span className="sr-only">{t.before} </span>
            <del>{won.format(receipt.draftMixed.totals[0].totalMinor)}</del>
            <strong>{won.format(mixed.totalMinor)}</strong>
          </dd>
        </div>
      </dl>
    </StoryPanel>,
  ];
  return (
    <StoryPlayback
      icon={<Store aria-hidden="true" />}
      labels={{ title: t.title, stages: t.stages, play: t.play, pause: t.pause, replay: t.replay }}
      frames={panels.map((panel, index) => ({
        tab: t.tabs[index],
        duration: [5600, 3200, 5400, 3700, 4200][index],
        panel,
      }))}
    />
  );
}
