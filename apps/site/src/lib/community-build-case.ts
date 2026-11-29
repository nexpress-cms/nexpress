import type { Locale } from "./locales";
import type { BuildCase } from "./site-build-case";

export const communityBuildCase = {
  en: {
    title: "Build a member community on NexPress",
    project: "repair-club",
    projectName: "Repair Club",
    author: "Club organizer",
    message:
      "Build Repair Club on NexPress. Anyone can read our notices and repair questions. Staff post notices, and members ask questions. Show me three ways to organize the home page before you build it.",
    compare: "Choose how people find their way into the club",
    directions: [
      {
        id: "bulletin",
        name: "Club bulletin",
        reason: "Put the next repair meetup on the front page.",
        instruction: "Lead with the pinned workshop notice. Put the questions board just below it.",
        build:
          "Place a Forum notice feed scoped to the notices board above the link to member questions.",
        check:
          "Pin the Saturday workshop notice and open the home page as a guest. Its headline should open the notice.",
      },
      {
        id: "questions",
        name: "Question desk",
        reason: "Make asking a repair question the first action.",
        instruction:
          "Show an Ask a question button beside the latest questions. Keep club notices within reach.",
        build:
          "Point Ask a question to the member composer and scope the latest-post feed to the questions board.",
        check:
          "On a phone, sign in as a member and follow Ask a question from the home page to the composer.",
      },
      {
        id: "directory",
        name: "Board directory",
        reason: "Let readers choose notices or questions at the door.",
        instruction:
          "Give each board its own card. Show who can post so newcomers know where to ask.",
        build:
          "Add the Forum board directory to the home page with board descriptions and posting policies visible.",
        check: "Follow both cards and confirm each opens the board named on the card.",
      },
    ],
    theme: "@nexpress/theme-community",
    work: [
      {
        surface: "notices",
        action: "Publish a public Forum board for staff notices. Pin the Saturday workshop post.",
      },
      {
        surface: "questions",
        action:
          "Publish a public board with member posting. Set new questions to publish immediately when they pass moderation.",
      },
    ],
    reviewer: "Club organizer + coding agent",
    checks: [
      {
        surface: "/boards/notices",
        action:
          "A guest reads the workshop notice. A regular member can read it and cannot create a notice.",
      },
      {
        surface: "/boards/questions/new",
        action:
          "A member posts a public question about chair glue. A second reader finds it on the questions board and opens it.",
      },
    ],
  },
  ko: {
    title: "NexPress로 회원 커뮤니티 만들기",
    project: "repair-club",
    projectName: "수리 모임",
    author: "모임 운영자",
    message:
      "NexPress로 동네 수리 모임을 만들어 줘. 공지와 수리 질문은 누구나 읽고, 공지는 운영진이, 질문은 회원이 쓰게 해 줘. 먼저 홈 시안 세 가지를 보여 줘. 내가 고르면 구현해 줘.",
    compare: "모임 홈에서 무엇을 먼저 보여 줄까요?",
    directions: [
      {
        id: "bulletin",
        name: "모임 소식지",
        reason: "다음 수리 모임 일정을 가장 먼저 보여 줍니다.",
        instruction:
          "상단에 고정한 수리 모임 공지를 먼저 보여 줘. 그 아래에서 질문 게시판으로 갈 수 있게 해 줘.",
        build:
          "홈 상단의 Forum 공지 목록에 공지 게시판의 고정 글을 연결하고 그 아래에 질문 게시판 입구를 둡니다.",
        check:
          "토요일 수리 모임 공지를 고정한 뒤 비회원으로 홈을 엽니다. 공지 제목을 누르면 본문이 열리는지 확인합니다.",
      },
      {
        id: "questions",
        name: "수리 질문방",
        reason: "홈에 들어오면 바로 수리 질문을 쓸 수 있습니다.",
        instruction:
          "최근 질문 옆에 ‘질문 쓰기’ 버튼을 놓고, 같은 화면에서 모임 공지도 찾을 수 있게 해 줘.",
        build:
          "‘질문 쓰기’를 회원용 작성 화면에 연결하고 최신 글 목록에는 질문 게시판의 글을 표시합니다.",
        check:
          "휴대폰에서 회원으로 로그인합니다. 홈의 ‘질문 쓰기’를 눌러 질문 작성 화면에 들어가는지 확인합니다.",
      },
      {
        id: "directory",
        name: "게시판 안내",
        reason: "공지와 질문 중 원하는 게시판을 먼저 고릅니다.",
        instruction: "게시판마다 안내 카드를 만들어 줘. 누가 글을 쓸 수 있는지도 표시해 줘.",
        build: "홈에 Forum 게시판 목록 블록을 놓고 각 게시판의 소개와 글쓰기 권한을 표시합니다.",
        check: "두 안내 카드를 각각 눌러 카드에 적힌 이름과 열린 게시판 이름이 같은지 확인합니다.",
      },
    ],
    theme: "@nexpress/theme-community",
    work: [
      {
        surface: "notices",
        action:
          "누구나 읽고 운영진만 글을 쓰는 공지 게시판을 발행합니다. 토요일 수리 모임 공지를 상단에 고정합니다.",
      },
      {
        surface: "questions",
        action:
          "누구나 읽고 회원이 글을 쓰는 질문 게시판을 발행합니다. 검토에 걸리지 않은 새 질문은 즉시 공개하도록 설정합니다.",
      },
    ],
    reviewer: "모임 운영자 + 코딩 에이전트",
    checks: [
      {
        surface: "/boards/notices",
        action:
          "비회원으로 모임 공지를 읽습니다. 일반 회원으로 로그인한 뒤에도 새 공지를 작성할 수 없는지 확인합니다.",
      },
      {
        surface: "/boards/questions/new",
        action:
          "회원이 의자 수리용 접착제를 묻는 공개 질문을 올립니다. 다른 독자가 질문 게시판에서 그 글을 찾아 본문을 엽니다.",
      },
    ],
  },
} satisfies Record<Locale, BuildCase>;
