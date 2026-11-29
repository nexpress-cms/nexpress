import { pagePath, type Locale } from "./locales";

export const blogDesigns = ["editorial", "notebook", "index"] as const;
export type BlogDesign = (typeof blogDesigns)[number];
export const articleSlugs = ["roof-rain", "first-train"] as const;

const routes = {
  home: [],
  "roof-rain": ["articles", "roof-rain"],
  "first-train": ["articles", "first-train"],
  tag: ["tags", "field-recording"],
} as const;

export type BlogView = keyof typeof routes;

export function blogExamplePath(locale: Locale, design: BlogDesign, view: BlogView = "home") {
  return `${pagePath(locale, "home")}examples/field-notes/${[design, ...routes[view]].join("/")}/`;
}

const views: BlogView[] = ["home", ...articleSlugs, "tag"];
const pages = blogDesigns.flatMap((design) =>
  views.map((view) => ({ design, view, parts: [design, ...routes[view]] })),
);

export function blogExampleParams() {
  return pages.map(({ parts }) => ({ parts }));
}

export function findBlogExample(parts: string[]) {
  return pages.find(
    (p) => p.parts.length === parts.length && p.parts.every((part, index) => part === parts[index]),
  );
}

export const fieldNotes = {
  en: {
    name: "Field Notes",
    tag: "Field recording",
    feature: "Featured story",
    entries: "Listening diary",
    index: "Subject index",
    more: "More from the journal",
    home: "Journal home",
    back: "Back to the site-building example",
    language: "한국어",
    skip: "Skip to the journal",
    tagIntro: "Two listening notes from the roof and the railway platform.",
    description: "Notes on the sounds that change a place.",
    designs: { editorial: "Feature magazine", notebook: "Field notebook", index: "Tag index" },
    articles: {
      "roof-rain": {
        title: "Rain on the studio roof",
        place: "The studio",
        date: "18 May",
        iso: "2026-05-18",
        time: "16:40",
        excerpt: "Under the open window, each drop left a different note on the metal roof.",
      },
      "first-train": {
        title: "Before the first train",
        place: "The platform",
        date: "09 May",
        iso: "2026-05-09",
        time: "05:12",
        excerpt: "A quiet platform has a rhythm of its own, long before the rails begin to sing.",
      },
    },
  },
  ko: {
    name: "필드노트",
    tag: "필드 레코딩",
    feature: "특집 글",
    entries: "소리 채집 일지",
    index: "주제별 색인",
    more: "함께 읽을 글",
    home: "블로그 홈",
    back: "사이트 제작 사례로 돌아가기",
    language: "English",
    skip: "블로그 본문으로 건너뛰기",
    tagIntro: "작업실 지붕과 기차역 승강장에서 채집한 소리를 모았습니다.",
    description: "공간을 바꾸는 작은 소리를 기록합니다.",
    designs: { editorial: "특집 매거진", notebook: "현장 일지", index: "태그 색인" },
    articles: {
      "roof-rain": {
        title: "작업실 지붕에 내리는 비",
        place: "작업실",
        date: "5월 18일",
        iso: "2026-05-18",
        time: "16:40",
        excerpt: "열어 둔 창 아래, 빗방울은 양철 지붕에 제각기 다른 소리를 남겼다.",
      },
      "first-train": {
        title: "첫차가 오기 전",
        place: "승강장",
        date: "5월 9일",
        iso: "2026-05-09",
        time: "05:12",
        excerpt: "선로가 울리기 한참 전부터 조용한 승강장에는 그곳만의 박자가 있었다.",
      },
    },
  },
};

export const articleBody = {
  en: {
    "roof-rain": [
      "From my desk the rain sounded like a single, steady hiss. At the window I could hear three surfaces. A hollow tap came from the loose edge of the roof, a softer patter from its painted center, and a regular knock from water dripping into a bucket below.",
      "I set the recorder on a folded towel just inside the sill and let a minute pass. In the gap after a gust, the bucket kept the beat. I marked that moment in my notebook so I could find the change by ear when I listened again.",
    ],
    "first-train": [
      "At the far end of the platform, the first sound I noticed was the clock. Then a bicycle wheel clicked outside the fence and someone folded a newspaper on the next bench. All three carried across the platform without a raised voice.",
      "I kept the recorder in the same place as the train approached. Listening back, I could tell when the rails began to hum by the instant the clock disappeared beneath them. The train only came into view a few seconds later.",
    ],
  },
  ko: {
    "roof-rain": [
      "책상에서는 빗소리가 한결같은 마찰음으로 들렸다. 창가로 다가가니 세 군데에서 다른 소리가 났다. 들뜬 지붕 끝은 텅텅 울렸고, 페인트칠한 가운데는 사뿐거렸다. 처마 아래 양동이에 떨어지는 물방울은 일정한 박자를 짚었다.",
      "창턱 안쪽에 수건을 접어 깔고 녹음기를 올려 둔 채 일 분을 기다렸다. 바람이 잦아들자 양동이 소리만 박자를 지켰다. 나중에 다시 들을 때 귀로 그 변화를 찾을 수 있게 수첩에 시각을 적었다.",
    ],
    "first-train": [
      "승강장 맨 끝에서 처음 들은 소리는 시계 초침이었다. 잠시 뒤 울타리 밖 자전거 바퀴가 딸깍거렸고, 옆 벤치에 앉은 사람이 신문을 접었다. 세 소리는 아무도 목소리를 높이지 않는 승강장을 가로질러 또렷하게 들려왔다.",
      "열차가 가까워지는 동안 녹음기를 그대로 두었다. 다시 들어 보니 선로가 울리기 시작한 순간을 금세 찾을 수 있었다. 초침 소리가 선로 소리에 묻히는 바로 그 지점이었다. 열차가 시야에 들어온 건 몇 초 뒤였다.",
    ],
  },
};
