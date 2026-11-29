import type { Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";
import { editorialGuideSections } from "./editorial-guides";

const skillPlan = "pnpm exec nexpress site skill install --client codex";

export const build = {
  en: {
    title: "Build a site with a coding agent",
    description:
      "Take a product documentation site from a brief to three design directions. Follow the choice through to working NexPress pages and a browser check your team can repeat.",
    prerequisite:
      "Start with the local project from the quickstart, a working database, and the product’s approved installation instructions. Open the repository in Codex or Claude Code.",
    prompt:
      "Build a documentation site for customers installing our product for the first time. We need a homepage, an installation guide and a troubleshooting page. I’ll supply the supported versions, installation steps, expected result and two common errors. Keep those instructions editable in NexPress. First, inspect the project and give me a page map and any questions. Then show me three designs using the same content on desktop and mobile. Let me choose one before you implement the pages.",
    sections: [
      {
        id: "brief",
        title: "Agree on what the reader should accomplish",
        paragraphs: [
          "The reader’s first visit ends when they can tell the product is running. Give the agent one real success signal from the product manual and one recovery step for each known error. Ask it to flag gaps in the source material.",
          "In this example the page map is `/` for orientation, `/install` for prerequisites, steps and the success signal, and `/troubleshooting` for symptoms, remedies and a link back to installation. Agree on which fields an editor should be able to update before comparing layouts.",
          "To use the experimental NexPress Build Skill, preview its installation from the project root. Use `--client claude` for Claude Code. Review the plan, then repeat it with `--apply` to install the skill. Its catalog inspection currently targets the standard scaffold on macOS, and its preview renderer needs Docker.",
        ],
        code: { label: "Preview the Build Skill installation", value: skillPlan },
      },
      {
        id: "compare",
        title: "Compare three ways into the same guide",
        paragraphs: [
          "Give each design the same three pages, sample text and viewport sizes. The sketches below illustrate what to compare. Ask the agent for desktop and mobile previews from your own project, then trace the same two tasks in each: start a fresh installation and recover from an error.",
          "With the Build Skill, have the agent inspect the installed catalog, validate the three drafts, render the set and independently validate the rendered previews. Review all six views together.",
        ],
        example: "build-directions",
      },
      {
        id: "choose",
        title: "Pick a direction and record the reason",
        paragraphs: [
          "For this audience, choose A. Its first action leads straight to installation. B gives returning readers quick access to any task, while C is a better entry point for someone who already has an error. Keep A’s checklist and add one recovery link beside the step where readers get stuck.",
        ],
        prompt:
          "Choose A, Guided start. Keep the installation checklist as the main action on the homepage. On the install page, put a Troubleshooting link beside the error-prone step and link back from its remedy. Show me the chosen desktop and mobile views, page routes and planned file changes. If you used the Build Skill, record A’s exact direction ID and hash from the validated set.",
      },
      {
        id: "implement",
        title: "Turn the chosen design into editable pages",
        steps: [
          "Ask the agent to match each part of A to the project’s existing theme, blocks and content fields. Specify where editors will change prerequisites, ordered steps, the success message and remedies. Review any proposed schema change and its migration.",
          "Have the agent wire the homepage action to `/install`, add the two source-backed remedies to `/troubleshooting`, and implement the return link. Ask for all three local page URLs plus the Admin location of the editable content.",
          "With the Build Skill, bind the blueprint to A and validate the plan. Run `site generate` on the private candidate first. Review its diff and verification output. To write the verified changes into the repository, acknowledge that exact blueprint hash with `--execute` and `--acknowledge-plan`.",
        ],
      },
      {
        id: "verify",
        title: "Walk the finished site as a first-time reader",
        paragraphs: [
          "Try the missing-dependency case. On a phone, open Home → Install → Missing dependency. The remedy should name the missing tool and take the reader back to the installation step that uses it. For the editor check, change the heading “Before you begin” to “Check prerequisites” in the local Admin. After publishing that local edit, reload /install and look for the new heading.",
        ],
        prompt:
          "Build the project and run its configured checks. Open the three local URLs at desktop and phone widths. From Home, follow Install, open the remedy for the sample error, then return to the guide. Use the keyboard to follow the same links. In the local Admin, edit a sample prerequisite and check the rendered page after saving it with the intended publication status. Give me the changed files, URLs, screenshots, actual check results and anything still unverified.",
        check:
          "Accept the handoff when the reader can finish that path, the success signal matches the source instructions, and the editor’s change appears on the intended page. If a mobile link is clipped or the content is stale, ask the agent to fix it and repeat that check.",
      },
      {
        id: "workshops",
        title: "Grow a workshop page into a calendar",
        paragraphs: [
          "A field recording workshop now runs at two venues. Give each session its own record so the organizer can change one meeting place without editing the page layout.",
          "The download contains the four source files changed in a create-nexpress 0.1.42 project. Save the patch in the project root and ask the agent to check it with `git apply --check workshop-calendar.patch` before using it. On the workshop information page, editors can still preview blocks in the active theme, compare revisions and schedule publication when the host scheduler is connected.",
        ],
        prompt:
          "Extend our local NexPress project with a workshop-sessions collection. Give each session a title, date and venue. Show published sessions in date order at /workshops. Set up December 5 at Riverside Studio and December 12 at Old Mill Hall. Show me the schema and migration before applying them locally.",
        steps: [
          "Have the agent register the collection with title, startsAt and venue fields, generate the migration and show which tables it will change. After reviewing it, apply it to the local project. The agent implements the public /workshops page and checks that both session records appear in Admin.",
          "Publish both sample sessions. Open the public calendar in a signed-out browser and confirm the two original venues. In NexPress Admin, open only the December 12 session, change Old Mill Hall to Harbor Studio, review the change and publish it.",
          "Ask the agent to reload /workshops in the signed-out browser and read back both dates and venues. Ask for the changed project files and the before-and-after results so another editor can repeat the check.",
        ],
        check:
          "On a local NexPress 0.4.7 site, publishing the change in Admin moved only the December 12 session to Harbor Studio. December 5 still showed Riverside Studio. Draft and private sessions stayed off the signed-out calendar.",
        reference: {
          label: "Download the verified collection and calendar changes (.patch)",
          href: "/examples/workshop-calendar.patch",
          download: true,
        },
      },
      ...editorialGuideSections.en,
    ],
  },
  ko: {
    title: "코딩 에이전트와 사이트 만들기",
    description:
      "제품 설치 문서 사이트를 예로 들어 기획을 전달하고 세 가지 시안을 비교합니다. 선택한 안을 편집 가능한 NexPress 페이지로 구현하고, 독자와 편집자의 관점에서 결과를 확인하세요.",
    prerequisite:
      "빠른 시작에서 만든 로컬 프로젝트와 데이터베이스를 실행하고, 제품팀이 확인한 설치 설명서를 준비하세요. 프로젝트 저장소를 Codex나 Claude Code에서 여세요.",
    prompt:
      "우리 제품을 처음 설치하는 고객을 위한 문서 사이트를 만들어 줘. 홈페이지, 설치 가이드, 문제 해결 페이지가 필요해. 지원 버전과 설치 순서, 성공 여부를 확인하는 방법, 자주 겪는 오류 두 가지는 내가 제공할게. 편집자가 NexPress에서 설명을 고칠 수 있게 해 줘. 먼저 프로젝트를 살펴보고 페이지 구성과 내가 결정할 사항을 알려 줘. 같은 콘텐츠로 시안 세 개를 만들고 각각 데스크톱과 모바일에서 보여 줘. 구현할 안은 내가 고를게.",
    sections: [
      {
        id: "brief",
        title: "독자가 어디까지 할 수 있어야 하는지 정하기",
        paragraphs: [
          "처음 온 독자가 제품이 정상적으로 실행됐는지 스스로 확인하면 목표를 달성한 것입니다. 제품 설명서에서 실제 성공 표시 하나와 알려진 오류별 해결 방법을 찾아 에이전트에게 건네세요. 자료에 빠진 단계가 있으면 질문으로 남겨 달라고 요청하세요.",
          "이 예시에서는 홈페이지(`/`)에서 설치를 시작하고, 설치 가이드(`/install`)에서 준비물과 절차, 성공 표시를 확인합니다. 문제 해결 페이지(`/troubleshooting`)에는 증상별 해결책과 설치 가이드로 돌아가는 링크를 둡니다. 편집자가 나중에 바꿀 항목까지 합의한 뒤 시안을 비교하세요.",
          "실험 기능인 NexPress Build Skill을 쓰려면 프로젝트 루트에서 설치 계획을 먼저 확인하세요. Claude Code는 `--client claude`를 사용합니다. 계획을 검토하고 같은 명령에 `--apply`를 추가하면 설치됩니다. 현재 카탈로그 조회는 macOS의 표준 생성 프로젝트를 지원하며, 시안 렌더링에는 Docker가 필요합니다.",
        ],
        code: { label: "Build Skill 설치 계획 확인", value: skillPlan },
      },
      {
        id: "compare",
        title: "같은 설치 가이드에 들어가는 세 가지 길 비교하기",
        paragraphs: [
          "세 시안의 페이지 구성과 예시 문구, 화면 크기를 같게 맞추세요. 아래 그림은 비교 방법을 설명하는 예시입니다. 실제 프로젝트에서도 시안마다 데스크톱과 모바일 미리보기를 받아 처음 설치할 때와 오류를 만났을 때 각각 어디로 가게 되는지 따라가 보세요.",
          "Build Skill을 쓴다면 설치된 카탈로그를 살펴보고 세 초안을 검증한 뒤 시안 묶음을 렌더링하도록 맡기세요. 독립적으로 다시 렌더링해 검증한 여섯 화면을 함께 보고 결정하세요.",
        ],
        example: "build-directions",
      },
      {
        id: "choose",
        title: "한 가지 안을 고르고 선택 이유 남기기",
        paragraphs: [
          "처음 설치하는 고객이 주 독자이므로 이 예시에서는 A안을 고릅니다. 첫 화면에서 바로 설치를 시작할 수 있기 때문입니다. B안은 필요한 작업을 이미 아는 재방문자에게, C안은 오류를 겪고 찾아온 독자에게 유리합니다. A안의 체크리스트를 유지하고, 자주 막히는 단계 옆에 해결책으로 가는 링크를 두기로 합니다.",
        ],
        prompt:
          "A안 ‘단계별 시작’으로 진행해 줘. 홈페이지에서는 설치 체크리스트를 가장 먼저 보여 줘. 설치 중 자주 막히는 단계 옆에 문제 해결 링크를 넣고, 해결책을 읽은 뒤 설치 가이드로 돌아올 수 있게 해 줘. 선택한 안의 데스크톱·모바일 화면과 페이지 경로, 수정할 파일을 보여 줘. Build Skill을 썼다면 검증된 시안 묶음에서 A안의 실제 ID와 해시도 기록해 줘.",
      },
      {
        id: "implement",
        title: "선택한 시안을 편집 가능한 페이지로 구현하기",
        steps: [
          "A안의 각 요소를 기존 테마, 블록, 콘텐츠 필드에 대응시켜 달라고 하세요. 편집자가 준비물, 설치 순서, 성공 메시지와 해결책을 어디서 고칠지 정합니다. 스키마를 바꿔야 한다면 변경 내용과 마이그레이션을 검토하세요.",
          "홈페이지의 설치 버튼을 `/install`에 연결하고, 자료로 확인한 두 가지 해결책을 `/troubleshooting`에 넣고, 설치 가이드로 돌아오는 링크까지 구현하도록 맡기세요. 완성된 로컬 페이지 주소 세 개와 Admin의 편집 위치를 받으세요.",
          "Build Skill을 쓴다면 선택한 A안에 설계도(blueprint)를 연결하고 계획을 검증하세요. 먼저 `site generate`로 격리된 후보 사본을 만들어 변경 내역과 검증 결과를 확인합니다. 검증한 변경을 저장소에 반영하려면 `--execute`를 추가하고 `--acknowledge-plan`에 검토한 설계도의 해시를 지정하세요.",
        ],
      },
      {
        id: "verify",
        title: "완성한 사이트에서 설치와 편집을 직접 검증하기",
        paragraphs: [
          "‘필수 도구 누락’을 예로 들어 보세요. 휴대폰에서 홈 → 설치 → 필수 도구 누락을 차례로 엽니다. 해결책에 빠진 도구의 이름이 나오고, 해당 도구가 필요한 설치 단계로 돌아올 수 있어야 합니다. 편집도 확인하세요. 로컬 Admin에서 ‘시작하기 전에’를 ‘준비물 확인’으로 고쳐 로컬에 발행한 뒤 /install을 새로 열었을 때 바뀐 제목이 보여야 합니다.",
        ],
        prompt:
          "프로젝트를 빌드하고 설정된 검사를 실행해 줘. 로컬 페이지 세 개를 데스크톱과 휴대폰 너비로 열어 봐. 홈에서 설치를 시작해 예시 오류의 해결책을 열고 다시 설치 가이드로 돌아가 줘. 키보드로도 같은 링크를 따라가 봐. 로컬 Admin에서 예시 준비물 하나를 수정하고 의도한 공개 상태로 저장한 뒤 페이지에 반영되는지 확인해 줘. 변경한 파일, 주소, 스크린샷, 실제 검사 결과와 아직 확인하지 못한 항목을 정리해 줘.",
        check:
          "설치와 문제 해결 경로를 끝까지 따라갈 수 있고, 성공 표시가 원문과 일치하며, 편집한 내용이 해당 페이지에 나타나면 인수할 수 있습니다. 모바일에서 링크가 잘리거나 이전 내용이 보이면 에이전트에게 수정을 맡기고 해당 검사를 다시 실행하세요.",
      },
      {
        id: "workshops",
        title: "워크숍 안내 페이지를 회차별 일정표로 확장하기",
        paragraphs: [
          "현장 녹음 워크숍이 두 장소에서 열립니다. 회차마다 별도 문서를 두면 담당자가 페이지 레이아웃을 손대지 않고 한 회차의 장소만 바꿀 수 있습니다.",
          "예제 파일에는 create-nexpress 0.1.42 프로젝트에서 바꾼 소스 파일 네 개가 들어 있습니다. 프로젝트 루트에 저장한 뒤 에이전트에게 `git apply --check workshop-calendar.patch`로 적용 가능 여부부터 확인해 달라고 하세요. 워크숍 안내 페이지에서는 활성 테마로 블록을 미리 보고 저장된 버전을 비교할 수 있습니다. 호스트에 스케줄러를 연결하면 발행 시간도 지정할 수 있습니다.",
        ],
        prompt:
          "로컬 NexPress 프로젝트에 workshop-sessions 컬렉션을 추가해 줘. 회차마다 이름, 날짜, 장소를 입력하고 발행한 회차를 /workshops에서 날짜순으로 볼 수 있게 해 줘. 12월 5일은 강변 스튜디오, 12월 12일은 물레방앗간 홀로 준비해 줘. 로컬 데이터베이스에 적용하기 전에 스키마와 마이그레이션부터 보여 줘.",
        steps: [
          "코딩 에이전트에게 title, startsAt, venue 필드로 컬렉션을 등록하고 마이그레이션이 어떤 테이블을 바꾸는지 보여 달라고 하세요. 검토한 뒤 로컬 프로젝트에 적용합니다. 에이전트는 공개 일정표 /workshops를 구현하고 Admin에서 두 회차를 확인합니다.",
          "예시 회차 두 건을 발행하세요. 로그아웃한 브라우저로 공개 일정표를 열어 두 장소를 확인합니다. Admin에서 12월 12일 회차만 열어 장소를 물레방앗간 홀에서 항구 스튜디오로 바꾸고 변경 내용을 확인한 뒤 발행하세요.",
          "에이전트에게 로그아웃한 브라우저에서 /workshops를 새로 열고 두 회차의 날짜와 장소를 읽어 달라고 하세요. 다음 편집자도 같은 검사를 할 수 있도록 변경한 파일과 공개 일정표의 수정 전후 결과를 받으세요.",
        ],
        check:
          "NexPress 0.4.7 로컬 사이트에서 Admin으로 변경 사항을 발행한 뒤 확인했습니다. 12월 12일만 항구 스튜디오로 바뀌고 12월 5일은 강변 스튜디오로 남았습니다. 초안과 비공개 회차는 로그아웃한 방문자의 일정표에 표시되지 않았습니다.",
        reference: {
          label: "검증한 컬렉션과 일정표 변경 파일 받기 (.patch)",
          href: "/examples/workshop-calendar.patch",
          download: true,
        },
      },
      ...editorialGuideSections.ko,
    ],
  },
} satisfies Record<Locale, GuideArticle>;
