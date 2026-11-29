import type { Locale } from "./locales";
import type { BuildCase } from "./site-build-case";

export const portfolioBuildCase = {
  en: {
    title: "Build a portfolio on NexPress",
    project: "studio-gyeol",
    projectName: "Studio Gyeol",
    author: "Studio designer",
    message:
      "Build our portfolio on NexPress. Here are the photos, roles and years for Still Chair and Pleat Lamp. Show me three layouts for the same two projects. I'll choose one before you build.",
    compare: "How should visitors discover the two projects?",
    directions: [
      {
        id: "gallery",
        name: "Cover gallery",
        reason: "Choose a project by its image.",
        instruction: "Put the chair and lamp side by side. Let either cover open the project.",
        build:
          "Lay out both covers in the Portfolio theme’s project grid. Link each cover and title to its project.",
        check:
          "At phone width, tap the lamp cover and check that Pleat Lamp opens with the lighting design credit.",
      },
      {
        id: "archive",
        name: "Year index",
        reason: "Find a project by year and role.",
        instruction:
          "List the newest work first. Show my role beside each title so clients can scan the list.",
        build:
          "Turn the project grid into a list sorted by the year field. Show the title and role in each row.",
        check:
          "Check that the 2025 lamp precedes the 2024 chair. Use the keyboard to open the chair from its row.",
      },
      {
        id: "process",
        name: "Process notebook",
        reason: "Start with a sketch of the chair.",
        instruction:
          "Lead with the chair sketch and explain how we arrived at the final seat. Put the lamp next.",
        build:
          "Use the chair project’s excerpt and sketch on the front page. Continue the story on its detail page and link to the lamp.",
        check:
          "Follow the chair sketch to the full account. Check that the finished piece and the link to Pleat Lamp are easy to find.",
      },
    ],
    theme: "@nexpress/theme-portfolio",
    work: [
      {
        surface: "posts · kind = project",
        action: "Save each piece as a project with its own slug, cover and description.",
      },
      {
        surface: "role · year",
        action:
          "Keep the studio’s contribution and completion year in editable fields. Show both on each detail page.",
      },
    ],
    reviewer: "Studio designer + coding agent",
    checks: [
      {
        surface: "NexPress Admin",
        action:
          "The designer checks the image credits and publishes both projects on the local site.",
      },
      {
        surface: "/work/<slug>",
        action:
          "The designer revises a role and republishes. The agent reloads the same project URL to check the new credit.",
      },
    ],
  },
  ko: {
    title: "NexPress로 포트폴리오 만들기",
    project: "studio-gyeol",
    projectName: "결 스튜디오",
    author: "스튜디오 디자이너",
    message:
      "NexPress로 우리 스튜디오 포트폴리오를 만들어 줘. ‘고요 의자’와 ‘주름 조명’ 사진, 맡은 역할, 제작 연도를 줄게. 두 작품으로 시안 세 개를 보여 주고 내가 고르면 구현해 줘.",
    compare: "두 작품을 어떤 순서로 만나게 할까요?",
    directions: [
      {
        id: "gallery",
        name: "작품 갤러리",
        reason: "사진을 보고 작품을 고르는 구성",
        instruction:
          "의자와 조명 사진을 나란히 놓아 줘. 사진을 누르면 해당 작품을 자세히 볼 수 있게 해 줘.",
        build:
          "포트폴리오 테마의 작품 그리드에 두 표지를 배치하고, 사진과 제목을 각 작품 상세에 연결합니다.",
        check:
          "모바일에서 조명 사진을 눌러 ‘주름 조명’ 상세가 열리고 조명 디자인 역할이 보이는지 확인합니다.",
      },
      {
        id: "archive",
        name: "연도별 작품 목록",
        reason: "제작 연도와 역할로 찾는 구성",
        instruction:
          "최근 작품부터 나열하고 제목 옆에 내 역할을 적어 줘. 의뢰인이 목록에서 바로 찾을 수 있게.",
        build:
          "연도 필드를 기준으로 최신 작품부터 정렬합니다. 목록 한 줄에 작품 제목과 담당 역할을 표시합니다.",
        check: "2025년 조명이 2024년 의자보다 먼저 나오는지 보고, 키보드로 의자 상세를 엽니다.",
      },
      {
        id: "process",
        name: "제작 노트",
        reason: "의자 스케치에서 시작하는 구성",
        instruction:
          "의자 스케치를 먼저 보여 주고 좌판이 완성되는 과정을 들려줘. 다음 작품으로 조명을 소개해 줘.",
        build:
          "첫 화면에 의자의 스케치와 작품 요약을 배치합니다. 상세에서 제작 과정을 읽고 조명으로 넘어가게 합니다.",
        check:
          "스케치에서 제작 과정으로 들어가 완성 사진과 다음 작품 ‘주름 조명’을 찾을 수 있는지 확인합니다.",
      },
    ],
    theme: "@nexpress/theme-portfolio",
    work: [
      {
        surface: "posts · kind = project",
        action: "두 작품을 각각 프로젝트 유형의 글로 저장하고 고유 주소, 표지, 설명을 지정합니다.",
      },
      {
        surface: "role · year",
        action:
          "스튜디오의 담당 역할과 제작 연도를 편집 가능한 필드에 담아 작품 상세에 표시합니다.",
      },
    ],
    reviewer: "스튜디오 디자이너 + 코딩 에이전트",
    checks: [
      {
        surface: "NexPress Admin",
        action: "디자이너가 사진 크레디트를 확인하고 로컬 사이트에 두 작품을 발행합니다.",
      },
      {
        surface: "/work/<slug>",
        action:
          "디자이너가 역할을 수정해 다시 발행합니다. 에이전트가 같은 작품 주소에서 바뀐 역할을 확인합니다.",
      },
    ],
  },
} satisfies Record<Locale, BuildCase>;
