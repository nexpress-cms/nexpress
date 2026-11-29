import receipt from "../../../public/examples/weekend-sale.json";
import type { Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";

const quotes = [
  { en: "Blue mug", ko: "파란 머그", quote: receipt.publishedBlue },
  { en: "Red mug", ko: "빨간 머그", quote: receipt.publishedRed },
  { en: "One of each", ko: "각각 한 개씩", quote: receipt.publishedMixed },
];

function quoteTable(locale: Locale) {
  const ko = locale === "ko";
  const won = new Intl.NumberFormat(ko ? "ko-KR" : "en-US", { style: "currency", currency: "KRW" });
  return {
    caption: ko ? "행사 중 게스트 장바구니에서 확인한 금액" : "Guest cart quotes during the sale",
    headers: ko
      ? ["담은 상품", "할인액", "상품 합계"]
      : ["Cart contents", "Discount", "Item total"],
    rows: quotes.map(
      (row) =>
        [
          row[locale],
          won.format(row.quote.totals[0].discountMinor),
          won.format(row.quote.totals[0].totalMinor),
        ] as const,
    ),
  };
}

export const shop = {
  en: {
    title: "Give your agent the weekend sale",
    description:
      "We asked a Codex agent to put one product on sale for a weekend. Follow its draft through a separate operator account to the guest cart, where only the blue mug earns the discount.",
    prerequisite:
      "Use a test store with Shop enabled. Publish two separate products in KRW, a blue mug at ₩20,000 and a red mug at ₩15,000. Give the agent a staff session with Editor access to this store. Keep a second staff session for the operator and a guest cart for the price check.",
    prompt:
      "Draft a weekend sale for our Seoul store. Take 10% off the blue mug from midnight on Saturday, November 28, 2026 until midnight at the start of Monday, November 30. Keep the red mug at full price. Find both products in the catalog and make the discount automatic, with no coupon. Save a draft and send me its ID, the target product, the discount and both times so I can review and publish it.",
    sections: [
      {
        id: "draft",
        example: "shop-sale",
        title: "Turn the brief into a discount draft",
        paragraphs: [
          "The external agent used the CMS REST API with an Editor session. It read the catalog at `GET /api/collections/shop-products` and selected the blue mug’s product ID. Blue and red were separate products in this store. A selected-product promotion applies to the product, including its variants.",
          "It submitted the promotion to `POST /api/collections/shop-promotions` with `_status` set to `draft`. The CMS saved “Weekend Blue Mug · 10% off” and returned HTTP 201 with its ID. The rule uses `automatic: true`, `kind: percentage`, `currency: KRW` and `value: 1000`. Shop measures percentages in basis points, so 1,000 gives a 10% discount. The `products` list contains just the blue mug’s ID and the target is `products`.",
        ],
        check:
          "Keep the returned promotion ID. Open the draft in Admin under Commerce → Promotions and match its product to the one you intend to discount.",
      },
      {
        id: "publish",
        title: "Review and publish the same draft",
        steps: [
          "While the promotion is still a draft, add one mug of each color to a guest cart. Even during the sale window, the two items should total ₩35,000 with zero discount.",
          "Check the selected product, KRW currency, automatic 10% discount and both dates. In Seoul, the start is November 28 at 00:00 and the end is November 30 at 00:00. The corresponding UTC values are `2026-11-27T15:00:00Z` and `2026-11-29T15:00:00Z`.",
          "Use the operator’s account to publish the reviewed record. In our test, a script used a separate Admin session to read the draft and send its reviewed fields with `_status` set to `published` to `PATCH /api/collections/shop-promotions/{id}`. The response returned HTTP 200 and the same ID. The published rule stays private in the CMS while Shop uses it to price carts.",
        ],
        check:
          "The store assigned publication to its operator. The default Shop collection lets staff with Editor access or above create and update promotions. Splitting the two roles is a store workflow.",
      },
      {
        id: "cart",
        title: "See which item earned the discount",
        paragraphs: [
          "Refresh the guest cart at `/shop/cart`. Shop recalculates its quote when the cart is read. You can also read `GET /api/plugins/shop/cart` in the same guest session and inspect `quote.totals` for the KRW subtotal, discount and total.",
          "We checked the three baskets below without entering a coupon. With one mug of each color, the blue mug received the full ₩2,000 discount and the red mug stayed at ₩15,000.",
        ],
        table: quoteTable("en"),
        reference: {
          label: "View the recorded test quotes (JSON)",
          href: "/examples/weekend-sale.json",
        },
        check:
          "In the mixed cart, match the ID in `quote.promotions.applied` to the operator’s published draft. Its `lineDiscounts` identify the discounted cart line.",
      },
      {
        id: "schedule",
        title: "Check the first and last moments of the sale",
        paragraphs: [
          "In the isolated store, we moved the test clock across both boundaries and requested a fresh cart quote each time. The start is inclusive. The end is exclusive.",
          "At 23:59:59.999 on Friday, the blue mug cost ₩20,000. At 00:00 on Saturday it fell to ₩18,000. We got the same ₩18,000 quote at 23:59:59.999 on Sunday. At 00:00 on Monday it returned to ₩20,000.",
        ],
      },
    ],
  },
  ko: {
    title: "에이전트에게 주말 기획전 맡기기",
    description:
      "Codex 에이전트에게 주말 동안 파란 머그만 할인해 달라고 요청했습니다. 에이전트가 어떤 초안을 만들었는지, 운영자가 무엇을 확인하고 발행했는지, 고객 장바구니 가격이 어떻게 달라졌는지 따라가 보세요.",
    prerequisite:
      "Shop을 활성화한 테스트 매장에 파란 머그 20,000원과 빨간 머그 15,000원을 별도 상품으로 발행하세요. 에이전트에는 이 매장의 편집자 권한이 있는 직원 세션을 연결하세요. 발행할 운영자의 직원 세션과 가격을 확인할 비회원 장바구니도 따로 준비합니다.",
    prompt:
      "서울 매장에서 2026년 11월 28일 토요일 0시부터 11월 30일 월요일 0시 전까지 파란 머그만 10% 할인하고 싶어. 빨간 머그는 정상가야. 카탈로그에서 두 상품을 확인하고 쿠폰 없이 적용되는 할인 초안을 만들어 줘. 발행은 내가 할게. 검토할 수 있도록 초안 ID와 대상 상품, 할인율, 시작·종료 시각을 알려 줘.",
    sections: [
      {
        id: "draft",
        example: "shop-sale",
        title: "요청을 상품 한 개의 할인 초안으로 만들기",
        paragraphs: [
          "외부 에이전트는 편집자 계정의 세션으로 CMS REST API에 접속했습니다. `GET /api/collections/shop-products`에서 카탈로그를 읽고 파란 머그의 상품 ID를 골랐습니다. 이 매장은 파란 머그와 빨간 머그를 별도 상품으로 등록했습니다. 선택 상품 할인은 해당 상품의 옵션에도 적용됩니다.",
          "`POST /api/collections/shop-promotions`로 초안을 저장하면서 `_status`는 `draft`로 지정했습니다. CMS는 ‘Weekend Blue Mug · 10% off’를 저장하고 HTTP 201과 초안 ID를 반환했습니다. 할인 조건은 `automatic: true`, `kind: percentage`, `currency: KRW`, `value: 1000`입니다. Shop은 1%를 100으로 저장하므로 1,000이 10%입니다. 할인 대상은 `products`로 설정하고 `products` 목록에는 파란 머그의 ID만 담았습니다.",
        ],
        check:
          "응답에 담긴 기획전 ID를 기록하세요. Admin의 Commerce → Promotions에서 초안을 열어 할인하려는 상품이 맞는지 확인하세요.",
      },
      {
        id: "publish",
        title: "운영자가 조건을 대조하고 발행하기",
        steps: [
          "아직 초안인 상태에서 비회원 장바구니에 머그를 한 개씩 담으세요. 행사 기간 안이어도 할인액은 0원이고 두 상품의 합계는 35,000원입니다.",
          "선택한 상품, 통화(KRW), 자동 할인 10%와 일정을 확인하세요. 서울 기준 시작은 11월 28일 0시, 종료는 11월 30일 0시입니다. UTC로 저장한 값은 각각 `2026-11-27T15:00:00Z`, `2026-11-29T15:00:00Z`입니다.",
          "운영자 계정으로 검토한 초안을 발행하세요. 테스트에서는 검증 프로그램이 별도 관리자 세션으로 초안을 읽고, 검토한 필드와 `_status: published`를 `PATCH /api/collections/shop-promotions/{id}`로 보냈습니다. CMS는 HTTP 200과 같은 문서 ID를 반환했습니다. 발행한 할인 규칙은 CMS에서 비공개로 유지되고 Shop이 장바구니 금액을 계산할 때 사용합니다.",
        ],
        check:
          "이번 매장은 발행을 운영자에게 맡겼습니다. Shop의 기본 컬렉션은 편집자 이상에게 기획전 생성·수정 권한을 줍니다. 작성과 발행을 나누는 것은 매장이 정한 운영 절차입니다.",
      },
      {
        id: "cart",
        title: "어느 상품에 할인이 적용됐는지 확인하기",
        paragraphs: [
          "비회원 장바구니 `/shop/cart`를 새로 고치면 Shop이 금액을 다시 계산합니다. 같은 비회원 세션으로 `GET /api/plugins/shop/cart`를 호출하면 `quote.totals`에서 원화 기준 상품 소계와 할인액, 적용 후 합계를 확인할 수 있습니다.",
          "쿠폰을 입력하지 않고 세 가지 조합을 확인했습니다. 두 색을 함께 담았을 때 할인액 2,000원은 전부 파란 머그에 적용됐고 빨간 머그는 15,000원을 유지했습니다.",
        ],
        table: quoteTable("ko"),
        reference: {
          label: "테스트 장바구니 조회 결과 보기 (JSON)",
          href: "/examples/weekend-sale.json",
        },
        check:
          "두 상품을 담은 장바구니의 `quote.promotions.applied`에서 운영자가 발행한 기획전 ID를 찾으세요. 해당 항목의 `lineDiscounts`를 보면 할인이 적용된 상품 줄을 확인할 수 있습니다.",
      },
      {
        id: "schedule",
        title: "토요일 시작 시각과 월요일 종료 시각 확인하기",
        paragraphs: [
          "격리된 매장의 테스트 시계를 행사 시작과 종료 전후로 옮겨 매번 장바구니 금액을 다시 조회했습니다. Shop은 시작 시각을 포함하고 종료 시각은 제외합니다.",
          "금요일 23시 59분 59.999초에 20,000원이던 파란 머그는 토요일 0시에 18,000원이 됐습니다. 일요일 23시 59분 59.999초에도 18,000원이었고, 월요일 0시에는 다시 20,000원이 됐습니다.",
        ],
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
