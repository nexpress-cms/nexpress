import { type Locale } from "@/lib/locales";

const english = {
  shared: {
    navigation: "Main navigation",
    product: "Product",
    developers: "Developers",
    skip: "Skip to content",
    copyPrompt: "Copy prompt",
    copyCommands: "Copy commands",
    copyCommand: "Copy install command",
    copied: "Copied",
    clipboardFailed: "Select the text and copy it manually. Clipboard access is unavailable.",
    license: "MIT License",
    releases: "Releases",
    footer: "An open-source CMS for Next.js.",
  },
  home: {
    title: "The CMS for building and running sites with agents",
    description:
      "Build a site with a coding agent. After launch, connect agents to review content and reports, propose edits in Agent Studio, and act within policies your team approves.",
    lead: "Let agents build",
    accent: "and run your site.",
    intro:
      "Give a coding agent your brief and it builds your site on NexPress, an open-source CMS. After launch, set up agents to monitor published pages and reported comments. See what they found and what they propose in Agent Studio.",
    start: "Start with an agent",
    seeSites: "See how agents build",
    scrollHint: "Scroll to explore the mark",
    heroFinding: {
      source: "Publisher · Scheduled review example",
      text: "The workshop page has no search description.",
      link: "See the proposed edit",
    },
    setupLabel: "Agent quickstart",
    setupRequest:
      "Create a local NexPress site called my-site and show me where to save our first draft.",
    stack: ["Next.js", "PostgreSQL", "Self-hosted", "MIT licensed"],
    workflowLabel: "Agent Studio",
    workflowTitle: "From a missing description to an edit you can review.",
    workflowIntro:
      "Once the workshop page is public, a scheduled Publisher review can pick up its empty search description. Publisher reads the page and prepares a ChangeSet with suggested wording. Your team sees the exact edit before deciding whether to apply it.",
    workflowSteps: [
      {
        title: "Finding",
        body: "In this example, Publisher is configured to review published pages on a schedule. The workshop page has an empty search description and a usable excerpt.",
      },
      {
        title: "Proposed edit",
        body: "Publisher proposes using the page’s own excerpt as its search description. Compare the two values and preview how the result could read.",
      },
      {
        title: "Decision",
        body: "An authorized reviewer approves or rejects the plan. After approval, an operator with apply permission applies that version and checks the recorded result in Activity.",
      },
    ],
    studioLink: "Set up a Publisher review",
    example: {
      label: "Publisher · Example ChangeSet",
      title: "Add a search description to the workshop page",
      proposal: "Page excerpt",
      approval: "Public page",
      state: "Unchanged while the proposal awaits approval",
      field: "Search description",
      before: "Current description",
      after: "Publisher’s proposal",
      beforeText: "No description set",
      afterText:
        "Learn to record the sounds around you and share your first recording at our field recording workshop.",
      preview: "Preview the proposed search result",
      pageTitle: "Field recording workshop | Field Notes",
      pagePath: "/workshop",
    },
    ownershipTitle: "What will you hand off to your agent?",
    readResult: "Example reply from Field Notes",
    ownership: [
      {
        id: "build" as const,
        title: "Plan the build",
        link: "Write a site brief",
        body: "Tell the agent who will visit and what they need to do. It maps the pages and compares three layouts before you choose one to build.",
      },
      {
        id: "deploy" as const,
        title: "Prepare the release",
        link: "Open the deployment guide",
        body: "Have the agent check database migrations and media storage. Use its results to decide when to release.",
      },
      {
        id: "gateway" as const,
        title: "Read your first posts",
        link: "Try a read-only connection",
        body: "Connect Codex or Claude Code with read access to this site and ask, “What have we published? List up to three post titles.”",
      },
    ],
  },
  developers: {
    title: "Developer quickstart",
    description:
      "Set up NexPress, connect a coding agent, and deploy your site. Configure automated moderation and learn when quarantine or restoration needs staff approval.",
    heading: "Build your first NexPress site",
    intro:
      "Have your coding agent set up NexPress locally. Save a draft, then give it a brief for the pages your readers need.",
    requirements: "Prerequisites",
    prerequisites: ["Node.js 20.19 or newer", "pnpm 10.33", "Docker Compose"],
    prerequisitesNote:
      "Docker Compose starts the bundled PostgreSQL database. For an existing PostgreSQL instance, skip the Compose command and enter its connection details in the setup wizard.",
    guideTitle: "Quickstart",
    firstRead: "Read published posts with your agent",
    onThisPage: "Developer navigation",
    setupFormat: "Setup instructions format",
    agent: "Agent prompt",
    fullPrompt: "Read the full prompt",
    terminal: "Terminal",
    agentIntro:
      "Paste this into Codex or Claude Code from the folder where you want to create the project.",
    terminalIntro:
      "Run these commands in order. Complete the setup wizard before starting the dev server.",
    finishTitle: "Save your first draft",
    finish: [
      "In the setup wizard, create your first admin account and choose a theme.",
      "When the dev server is ready, open /admin at the URL printed in the terminal and sign in.",
      "In Posts, create a post and save it as a draft. Open the public site in a separate tab to see the theme you selected.",
    ],
    site: "Local site",
    admin: "Local Admin",
    portNote:
      "The examples use port 3000. If the dev server selects another port, use the URL it prints.",
    troubleshootingTitle: "If setup stops",
    troubleshooting:
      "Check that the database is running and that its connection settings match your project. In a browserless environment, run pnpm run setup -- --cli to use the terminal wizard.",
    troubleshootingLink: "Troubleshoot first boot",
    docsTitle: "From site brief to daily operations",
    docsIntro:
      "Build and deploy your site, then put agents to work on promotions, community moderation and site operations.",
    moderationSetup: "Read the host requirements for automatic quarantine",
    approvalHeading: "When is approval needed?",
    forumTopicsTitle: "Everyday forum operations",
    forumTopics: {
      boardSettings: {
        title: "Review posts before publication",
        body: "Let questions go live immediately or send member posts to the review queue. Set the policy for each board.",
      },
      subscriptions: {
        title: "Notify subscribers",
        body: "A reply that also mentions a subscriber produces one notification. Members can opt into email digests once mail delivery and the job worker are configured.",
      },
      inquiries: {
        title: "Answer product questions",
        body: "Publish a member-write product questions board. When staff add the first official answer, the person who asked gets an inbox notification.",
      },
    },
    beforeYouStart: "Before you start",
    contents: "On this page",
    handoff: "Prompt for your coding agent",
    publisherGoal: "Run goal for Publisher",
    shopSession: "Connect an agent with a staff session",
    verifyStep: "What to check",
    continueWith: "Continue with",
    source: "Technical reference on GitHub",
    guides: {
      build: {
        title: "Build with a coding agent",
        body: "Compare three designs for one brief, choose a direction and verify the finished pages.",
      },
      gateway: {
        title: "Connect an agent with MCP",
        body: "Configure Agent Gateway for your site and start with a read-scoped connection.",
      },
      studio: {
        title: "Operate with Agent Studio",
        body: "Configure host-installed services and review proposals, previews, approval decisions, and activity.",
      },
      deploy: {
        title: "Deploy and verify a release",
        body: "Choose a host and check database, storage, migration, and environment requirements before launch.",
      },
      community: {
        title: "Automate community moderation",
        body: "Screen incoming comments and assess related reports. See when a policy can quarantine and restore content automatically, and when staff approval is required.",
      },
      operator: {
        title: "Operator diagnostics and recovery",
        body: "A backlog can trigger a queue check. For a failed agent run, Operator can prepare a separate retry plan for approval.",
      },
      shop: {
        title: "Run a weekend sale with an agent",
        body: "Give an agent the sale brief, publish its discount draft and check exactly which cart items qualify.",
      },
      guardian: {
        title: "Guardian sign-in protection",
        body: "Guardian groups repeated failures into an incident. See when an escalated incident qualifies for a temporary, policy-based limit.",
      },
    },
  },
};

const korean: typeof english = {
  shared: {
    navigation: "주 메뉴",
    product: "제품",
    developers: "개발자",
    skip: "본문으로 건너뛰기",
    copyPrompt: "프롬프트 복사",
    copyCommands: "명령어 복사",
    copyCommand: "설치 명령 복사",
    copied: "복사됨",
    clipboardFailed: "클립보드를 사용할 수 없습니다. 텍스트를 선택해 직접 복사하세요.",
    license: "MIT 라이선스",
    releases: "릴리스",
    footer: "Next.js를 위한 오픈소스 CMS.",
  },
  home: {
    title: "에이전트와 사이트를 만들고 운영하는 CMS",
    description:
      "기획을 받아 사이트를 만드는 코딩 에이전트부터 발행 후 글과 신고를 점검하는 운영 에이전트까지. Agent Studio에서 수정 근거를 검토하고 정책에 맞게 조치하세요.",
    lead: "사이트 제작과 운영을",
    accent: "에이전트에게 맡기세요.",
    intro:
      "NexPress는 사이트 운영을 자동화하는 오픈소스 CMS입니다. 기획을 건네면 코딩 에이전트가 페이지를 만듭니다. 발행 후에는 연결한 운영 에이전트가 글과 신고를 점검하고, 발견한 문제와 수정 제안을 Agent Studio에 모읍니다.",
    start: "에이전트로 시작하기",
    seeSites: "사이트 제작 사례 보기",
    scrollHint: "스크롤해 마크의 구조 살펴보기",
    heroFinding: {
      source: "Publisher · 예약 점검 예시",
      text: "워크숍 안내 페이지에 검색 설명이 비어 있습니다.",
      link: "에이전트가 제안한 문구 보기",
    },
    setupLabel: "에이전트 빠른 시작",
    setupRequest:
      "my-site라는 이름으로 로컬 NexPress 사이트를 만들고 첫 초안을 저장할 곳을 알려줘.",
    stack: ["Next.js", "PostgreSQL", "직접 호스팅", "MIT 라이선스"],
    workflowLabel: "Agent Studio",
    workflowTitle: "검색 설명이 빠진 페이지, 어떤 문구를 넣을까요?",
    workflowIntro:
      "워크숍 페이지를 발행한 뒤 Publisher에 예약 점검을 맡겨 보세요. 검색 설명이 비어 있으면 페이지에서 알맞은 문구를 찾아 변경안(ChangeSet)을 준비합니다. 편집팀은 원문과 수정안을 나란히 보고 반영할지 결정합니다.",
    workflowSteps: [
      {
        title: "발견",
        body: "이 예시에서 Publisher는 예약 시각에 지정된 공개 페이지를 점검합니다. 워크숍 안내에는 요약문이 있지만 검색 설명은 비어 있습니다.",
      },
      {
        title: "수정 제안",
        body: "Publisher가 페이지의 요약문을 검색 설명으로 제안합니다. 현재 값과 제안 문구를 비교하고 검색 결과 미리보기에서 읽어 보세요.",
      },
      {
        title: "반영 결정",
        body: "검토 권한자가 계획을 승인하거나 반려합니다. 승인하면 적용 권한이 있는 운영자가 검토한 버전을 반영하고 Activity에서 결과를 확인합니다.",
      },
    ],
    studioLink: "Publisher 점검 설정하기",
    example: {
      label: "Publisher · 변경안 예시",
      title: "워크숍 안내 페이지에 검색 설명 추가",
      proposal: "페이지에 있는 요약문",
      approval: "공개 페이지",
      state: "승인 대기 중에는 기존 내용 유지",
      field: "검색 설명",
      before: "현재 검색 설명",
      after: "Publisher 제안",
      beforeText: "입력된 설명 없음",
      afterText:
        "소리 채집 워크숍에서 주변 소리를 녹음하는 방법을 배우고 첫 녹음 파일을 함께 들어봅니다.",
      preview: "제안 문구로 검색 결과 미리보기",
      pageTitle: "소리 채집 워크숍 | 필드노트",
      pagePath: "/workshop",
    },
    ownershipTitle: "에이전트에게 어떤 일을 맡길까요?",
    readResult: "필드노트의 예시 응답",
    ownership: [
      {
        id: "build" as const,
        title: "제작 기획",
        link: "사이트 기획서 작성하기",
        body: "누가 방문하고 무엇을 하려는지 알려 주세요. 에이전트가 페이지 구성과 세 가지 시안을 제시하면 구현할 안을 고릅니다.",
      },
      {
        id: "deploy" as const,
        title: "배포 준비",
        link: "배포 가이드 보기",
        body: "데이터베이스 마이그레이션과 미디어 저장소 점검을 맡기세요. 에이전트가 가져온 결과를 보고 출시 시점을 정합니다.",
      },
      {
        id: "gateway" as const,
        title: "내 에이전트로 첫 글 조회",
        link: "읽기 전용으로 연결하기",
        body: "Codex나 Claude Code에 이 사이트의 읽기 권한을 주고 물어보세요. “우리가 발행한 글 제목을 세 개까지만 보여줘.”",
      },
    ],
  },
  developers: {
    title: "개발자 빠른 시작",
    description:
      "NexPress 설치부터 에이전트 연결과 배포까지 따라 해 보세요. 댓글·신고 자동 검토를 설정하고 자동 격리·복구 조건과 운영자 승인이 필요한 경우를 확인하세요.",
    heading: "첫 NexPress 사이트 만들기",
    intro:
      "코딩 에이전트에게 로컬 설치를 맡기세요. 첫 초안을 저장한 뒤, 독자에게 필요한 페이지를 설명하고 제작을 시작하세요.",
    requirements: "사전 준비",
    prerequisites: ["Node.js 20.19 이상", "pnpm 10.33", "Docker Compose"],
    prerequisitesNote:
      "Docker Compose는 프로젝트에 포함된 PostgreSQL을 실행합니다. 기존 PostgreSQL을 사용한다면 Compose 명령을 건너뛰고 설정 마법사에서 연결 정보를 입력하세요.",
    guideTitle: "빠른 시작",
    firstRead: "에이전트로 발행 글 조회하기",
    onThisPage: "개발자 메뉴",
    setupFormat: "설치 안내 형식",
    agent: "에이전트 프롬프트",
    fullPrompt: "전체 프롬프트 보기",
    terminal: "터미널",
    agentIntro: "프로젝트를 만들 폴더에서 Codex나 Claude Code를 열고 이 프롬프트를 붙여넣으세요.",
    terminalIntro:
      "아래 명령을 차례로 실행하세요. 개발 서버를 시작하기 전에 설정 마법사를 완료하세요.",
    finishTitle: "첫 초안 저장하기",
    finish: [
      "설정 마법사에서 첫 관리자 계정을 만들고 테마를 선택하세요.",
      "개발 서버가 뜨면 터미널에 나온 주소에서 /admin을 열고 로그인하세요.",
      "Posts에서 새 글을 작성하고 초안으로 저장하세요. 공개 사이트는 별도 탭에서 열어 선택한 테마를 확인하세요.",
    ],
    site: "로컬 사이트",
    admin: "로컬 Admin",
    portNote:
      "예시는 3000번 포트를 사용합니다. 개발 서버가 다른 포트를 선택하면 터미널에 출력된 주소를 사용하세요.",
    troubleshootingTitle: "설치가 멈췄을 때",
    troubleshooting:
      "데이터베이스가 실행 중이고 연결 설정이 프로젝트와 일치하는지 확인하세요. 브라우저가 없는 환경에서는 pnpm run setup -- --cli로 터미널 마법사를 실행할 수 있습니다.",
    troubleshootingLink: "첫 실행 문제 해결",
    docsTitle: "사이트 기획부터 운영까지",
    docsIntro:
      "사이트를 만들고 배포한 뒤 기획전 준비와 커뮤니티 검토, 사이트 운영을 에이전트에게 맡기는 방법을 안내합니다.",
    moderationSetup: "자동 격리에 필요한 호스트 설정 보기",
    approvalHeading: "운영자 승인은 언제 필요한가요?",
    forumTopicsTitle: "게시판에서 자주 하는 일",
    forumTopics: {
      boardSettings: {
        title: "회원 글 발행 전 검토",
        body: "질문을 바로 공개할지, 회원 글을 검토 대기열로 보낼지 게시판마다 정할 수 있습니다.",
      },
      subscriptions: {
        title: "구독자에게 새 소식 알리기",
        body: "구독자를 멘션한 답글도 알림은 한 번만 갑니다. 메일 발송과 작업 워커를 연결하면 회원이 이메일 요약을 신청할 수 있습니다.",
      },
      inquiries: {
        title: "상품 문의에 공식 답변 달기",
        body: "회원이 글을 쓸 수 있는 상품 문의 게시판을 발행하세요. 담당자가 첫 공식 답변을 달면 질문한 회원의 알림함에 소식이 도착합니다.",
      },
    },
    beforeYouStart: "시작하기 전에",
    contents: "이 가이드의 내용",
    handoff: "코딩 에이전트에게 맡기기",
    publisherGoal: "Publisher에게 맡길 작업 목표",
    shopSession: "직원 세션으로 에이전트 연결하기",
    verifyStep: "확인할 점",
    continueWith: "이어서 읽기",
    source: "GitHub에서 기술 문서 보기",
    guides: {
      build: {
        title: "코딩 에이전트로 사이트 만들기",
        body: "하나의 기획으로 시안 세 개를 비교하고, 선택한 안을 실제 페이지로 구현해 검증하세요.",
      },
      gateway: {
        title: "MCP로 에이전트 연결하기",
        body: "사이트에 Agent Gateway를 구성하고 읽기 권한으로 연결하세요.",
      },
      studio: {
        title: "Agent Studio로 운영하기",
        body: "호스트에 운영 서비스를 구성하고 변경안, 미리보기, 승인 결정, 활동 기록을 확인하세요.",
      },
      deploy: {
        title: "배포하고 결과 확인하기",
        body: "호스트를 선택하고 배포 전에 데이터베이스, 저장소, 마이그레이션, 환경 요구사항을 확인하세요.",
      },
      community: {
        title: "댓글·신고 검토 자동화하기",
        body: "새 댓글을 검사하고 관련 신고를 함께 평가하세요. 정책에 따라 자동으로 격리·복구하는 조건과 운영자가 건별로 승인하는 절차를 확인할 수 있습니다.",
      },
      operator: {
        title: "Operator의 작업 진단과 복구",
        body: "작업이 쌓이면 대기열 진단을 시작할 수 있습니다. 이미 실패한 에이전트 실행은 Operator가 별도의 재시도 계획을 준비해 승인을 받습니다.",
      },
      shop: {
        title: "에이전트에게 주말 기획전 맡기기",
        body: "행사 조건을 전달하고 에이전트가 만든 할인 초안을 발행한 뒤, 장바구니에서 어떤 상품에 할인이 적용되는지 확인하세요.",
      },
      guardian: {
        title: "Guardian의 로그인 보호",
        body: "Guardian이 반복 실패를 한 사건으로 묶습니다. 담당자가 심각도를 높인 뒤 정책에 따라 인증 요청을 잠시 제한하는 조건을 설명합니다.",
      },
    },
  },
};

export const copy = { en: english, ko: korean } satisfies Record<Locale, typeof english>;
