import { fieldNotes, type BlogDesign } from "./blog-example";
import type { Locale } from "./locales";
import type { BuildCase } from "./site-build-case";

export const blogBuildCase = {
  en: {
    title: "Build a blog on NexPress",
    project: "field-notes",
    projectName: fieldNotes.en.name,
    author: "Editor",
    message:
      "Build Field Notes on NexPress. Our editors will manage posts and tags in Admin. Use these two field recordings to propose three blog layouts. Wait for my choice before you build.",
    compare: "Choose a layout for the same two posts",
    directions: [
      {
        id: "editorial",
        name: fieldNotes.en.designs.editorial,
        reason: "Lead with a featured story.",
        instruction: "Give the lead post the cover. Pull its headline and excerpt from NexPress.",
        build:
          "Use a featured post on the Default theme’s blog index. Show its saved headline and excerpt above the second story.",
        check:
          "Open the featured headline from the cover and check that its title matches the published post.",
      },
      {
        id: "notebook",
        name: fieldNotes.en.designs.notebook,
        reason: "Browse entries by date and time.",
        instruction: "Arrange the published posts by date, with each recording as a journal entry.",
        build:
          "Render the published posts as dated entries. Link each recording’s title to its article.",
        check:
          "Find the newer recording first, open it and check that the title matches the entry.",
      },
      {
        id: "index",
        name: fieldNotes.en.designs.index,
        reason: "Start with a subject, then find a story.",
        instruction:
          "Put tags first. Under each topic, list the published posts that share that tag.",
        build:
          "Lead the blog index with tags. Connect each subject to its tag archive and the posts filed there.",
        check: "Select Field recording in the index and check that the archive lists both stories.",
      },
    ],
    theme: "@nexpress/theme-default",
    work: [
      {
        surface: "posts",
        action:
          "Keep both manuscripts in the Posts collection so editors can revise them in Admin.",
      },
      {
        surface: "tags",
        action:
          "Attach the Field recording tag to both posts so readers can continue to the next story.",
      },
    ],
    reviewer: "Editor + coding agent",
    checks: [
      {
        surface: "NexPress Admin",
        action:
          "The editor previews the two drafts, checks the titles and publishes them on the local site.",
      },
      {
        surface: "/blog/<slug> → /tag/<slug>",
        action:
          "The agent follows the first post’s tag to the second story and repeats the journey at phone width.",
      },
    ],
  },
  ko: {
    title: "NexPress로 블로그 만들기",
    project: "field-notes",
    projectName: fieldNotes.ko.name,
    author: "편집자",
    message:
      "NexPress로 소리 채집 블로그 ‘필드노트’를 만들어 줘. 편집자가 Admin에서 글과 태그를 관리할 거야. 이 원고 두 편으로 시안 세 개를 보여 주고, 내가 고르면 구현해 줘.",
    compare: "같은 원고 두 편으로 만든 시안을 골라 보세요",
    directions: [
      {
        id: "editorial",
        name: fieldNotes.ko.designs.editorial,
        reason: "대표 글을 먼저 읽는 구성",
        instruction:
          "표지에는 대표 글을 크게 실어 줘. 제목과 요약은 NexPress에 저장한 글에서 가져와 줘.",
        build:
          "기본 테마의 글 목록에서 대표 글을 앞세웁니다. 저장된 제목과 요약을 두 번째 글보다 먼저 보여줍니다.",
        check: "표지에서 대표 글을 열고 제목이 발행본과 같은지 확인합니다.",
      },
      {
        id: "notebook",
        name: fieldNotes.ko.designs.notebook,
        reason: "날짜와 시각을 따라 읽는 구성",
        instruction: "발행한 글을 날짜순으로 배치해서 녹음 한 편이 일지 한 항목이 되게 해 줘.",
        build:
          "발행한 글을 날짜순으로 일지에 담습니다. 각 녹음의 제목을 누르면 해당 글이 열리게 합니다.",
        check: "최근 녹음이 먼저 보이는지, 제목을 누르면 같은 녹음의 본문이 열리는지 확인합니다.",
      },
      {
        id: "index",
        name: fieldNotes.ko.designs.index,
        reason: "관심 주제에서 글을 찾는 구성",
        instruction: "태그를 먼저 보여 줘. 주제를 고르면 그 태그로 발행한 글을 모아 줘.",
        build:
          "글 목록 첫 화면에 태그를 배치합니다. 각 주제를 태그별 목록에 연결해 해당 글을 모아 보여줍니다.",
        check: "색인에서 ‘필드 레코딩’을 선택하고 두 글이 모두 목록에 나타나는지 확인합니다.",
      },
    ],
    theme: "@nexpress/theme-default",
    work: [
      {
        surface: "posts",
        action: "원고 두 편을 글 컬렉션에 담아 편집자가 Admin에서 계속 고칠 수 있게 합니다.",
      },
      {
        surface: "tags",
        action:
          "두 글에 ‘필드 레코딩’ 태그를 붙여 독자가 같은 주제의 다음 글을 찾을 수 있게 합니다.",
      },
    ],
    reviewer: "편집자 + 코딩 에이전트",
    checks: [
      {
        surface: "NexPress Admin",
        action: "편집자가 두 초안을 미리 보고 제목을 확인한 뒤 로컬 사이트에 발행합니다.",
      },
      {
        surface: "/blog/<slug> → /tag/<slug>",
        action:
          "에이전트가 첫 글의 태그를 눌러 두 번째 글로 이동합니다. 모바일 너비에서도 같은 동선을 확인합니다.",
      },
    ],
  },
} satisfies Record<Locale, BuildCase<BlogDesign>>;
