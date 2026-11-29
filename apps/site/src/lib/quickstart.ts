const create = "pnpm create nexpress@0.1.42 my-site --yes";
const install = "pnpm install";
const database = "docker compose -f docker/docker-compose.yml up -d db";
const setup = "pnpm run setup";
const start = "pnpm dev";

export const firstCommand = create;
export const terminalCommands = [create, "cd my-site", install, database, setup, start].join(
  " &&\n",
);

export const agentPrompts = {
  en: `Help me set up a local NexPress project named my-site.

1. Check for Node.js 20.19 or newer, pnpm 10.33, and Docker Compose. If a prerequisite is missing, tell me which one and stop there.
2. Run \`${create}\`. In my-site, run \`${install}\` and \`${database}\`.
3. Run \`${setup}\` and tell me the local wizard URL. I’ll create the first admin account and pick a theme there. If there’s no browser, guide me through the CLI setup instead.
4. When I confirm the wizard has finished, run \`${start}\`. Check that the site and /admin respond, then share their actual URLs so I can save my first draft.

Keep the work local and tell me which step failed if you hit a blocker.`,
  ko: `my-site라는 이름으로 로컬 NexPress 프로젝트를 만들어줘.

1. Node.js 20.19 이상, pnpm 10.33, Docker Compose가 준비됐는지 확인해줘. 빠진 항목이 있다면 무엇인지 알려주고 기다려줘.
2. \`${create}\`를 실행해줘. my-site 폴더에서 \`${install}\`과 \`${database}\`를 실행해줘.
3. \`${setup}\`을 실행하고 로컬 설정 마법사 주소를 알려줘. 첫 관리자 계정과 테마는 내가 선택할게. 브라우저가 없는 환경이라면 터미널 설정으로 안내해줘.
4. 설정을 마쳤다고 알려주면 \`${start}\`를 실행해줘. 사이트와 /admin이 열리는지 확인하고, 첫 초안을 만들 수 있게 실제 접속 주소를 알려줘.

로컬에서만 작업하고 문제가 생기면 어느 단계에서 멈췄는지 알려줘.`,
} as const;
