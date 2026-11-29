import { type Locale } from "@/lib/locales";
import { type GuideArticle } from "./article";

const localPlan = "pnpm exec nexpress agent connect --client codex --transport stdio";
const remotePlan =
  "pnpm exec nexpress agent connect --client codex --transport http --origin https://cms.example.com";

export const gateway = {
  en: {
    title: "Connect your agent to NexPress",
    description:
      "Give your coding agent a read-only view of the site it helped build. Through the Model Context Protocol (MCP), it can inspect the site and help you decide which content to work on next.",
    prerequisite:
      "Start with a working NexPress project, Codex or Claude Code, and an operator with `admin.manage` access to the target site.",
    prompt:
      "Help me connect my coding agent to this NexPress project for a read-only editorial inventory. Check the host wiring and site settings, then show me the local MCP connection plan. Tell me when I need to issue the credential in Agent Studio. I’ll supply it through the client environment. Once connected, inspect the site and, if permitted, list up to three published post titles. Report any missing capability and leave the content unchanged.",
    sections: [
      {
        id: "prepare-host",
        title: "Prepare the host and the site",
        paragraphs: [
          "A fresh project ships with Agent Gateway disabled. Ask the coding agent to inspect the server bootstrap before configuring the MCP client.",
        ],
        steps: [
          "Configure the host with `createAgentGatewayServiceV1`, the shared `createAgentCapabilityAdmissionServiceV1` and `createAgentMcpGatewayV1`. Pass the gateway and mcp services to `createAgentStudioServerRuntimeV1`, then pass that runtime to `createBootstrap`. Keep the token and cursor signing keys on the server.",
          "Set `agents.gateway.stdio` to read in the deployment’s `nexpress.config.ts`. Wire `resolveSiteGatewaySettings` so the target site also returns read for stdio.",
          "In Agent Studio, open Connections → Gateway inbound and create an external principal. Use `site:read` for site inspection and `content:read` for the editorial inventory. Issue an expiring stdio service token with a read ceiling and the scopes you need. Save the value in your secret store when it appears. The credential identifies the site.",
        ],
      },
      {
        id: "configure-client",
        title: "Connect your local coding agent",
        paragraphs: [
          "From the NexPress project root, preview the files the helper will create. For Claude Code, replace codex with claude.",
        ],
        code: { label: "Preview the Codex connection", value: localPlan },
        steps: [
          "Review the plan, then repeat the command with `--apply`. It writes the project’s MCP client configuration and the NexPress Agent Skill.",
          "Supply `NP_AGENT_SERVICE_TOKEN` from your secret store to the client process and start or restart the client in the project. The client launches a local MCP process over stdin and stdout.",
          "Run `codex mcp list` or `claude mcp get nexpress` to check the registration. If startup reports `MCP_STDIO_CREDENTIAL_REQUIRED`, check that the client process inherited the environment variable.",
        ],
      },
      {
        id: "inspect-site",
        title: "Verify the connection with a real read",
        prompt:
          "Which site are you connected to? Read its public, published posts and list up to three titles. If there are no posts yet, say so.",
        steps: [
          "Ask the agent to list the tools the server offers and call `inspect_site` if available. Confirm the returned site summary matches the project.",
          "If `query_content` is available, ask for up to three titles from the published posts collection, using the collection and field names exposed by the schema. An empty result is a valid response on a new site.",
        ],
        check:
          "A returned site summary verifies the read. If the request is denied, ask the operator to check the site’s Gateway setting, the principal’s scopes and the token’s transport and expiry.",
      },
      {
        id: "hosted-site",
        title: "Connect to a hosted site over HTTPS",
        paragraphs: [
          "For a hosted site, set `agents.gateway.mcpHttp` to read at the deployment and site levels. The host must install the Gateway, MCP and OAuth services with dedicated token keys, an ES256 signing key and the site’s canonical HTTPS origin.",
        ],
        code: {
          label: "Preview remote registration · replace the example origin",
          value: remotePlan,
        },
        steps: [
          "Run the command with your site’s origin and chosen client. In Agent Studio, register the public client with the exact redirect URI printed by the helper.",
          "Repeat the command with `--client-id` followed by the issued public client ID and `--apply`. For Codex, run `codex mcp login nexpress`. In Claude Code, open `/mcp` and select nexpress.",
          "Review the site, scopes and read mode on the consent screen. After granting access, repeat the site inspection. If `/api/mcp` returns 404, check the deployment and site settings, canonical origin and installed services with the host operator.",
        ],
      },
    ],
  },
  ko: {
    title: "에이전트를 NexPress에 연결하기",
    description:
      "사이트를 만든 코딩 에이전트에 읽기 권한을 부여하세요. MCP(Model Context Protocol)를 통해 실제 사이트의 구성과 콘텐츠를 살펴보고 다음에 손볼 글을 함께 고를 수 있습니다.",
    prerequisite:
      "실행 중인 NexPress 프로젝트와 Codex 또는 Claude Code가 필요합니다. 대상 사이트에서 `admin.manage` 권한이 있는 운영자가 연결 설정을 담당합니다.",
    prompt:
      "이 NexPress 프로젝트에 코딩 에이전트를 읽기 전용으로 연결해 콘텐츠를 살펴보고 싶어. 호스트의 서비스 구성과 사이트 설정을 확인한 뒤 로컬 MCP 연결 계획을 보여줘. Agent Studio에서 내가 인증 정보를 발급할 차례가 되면 알려줘. 토큰은 내가 클라이언트 환경 변수로 전달할게. 연결되면 사이트를 확인하고, 권한이 있다면 발행된 글 제목을 최대 세 개 뽑아줘. 사용할 수 없는 기능은 알려주고 콘텐츠는 그대로 둬.",
    sections: [
      {
        id: "prepare-host",
        title: "호스트와 사이트 준비하기",
        paragraphs: [
          "새 프로젝트에서는 Agent Gateway가 꺼져 있습니다. MCP 클라이언트를 설정하기 전에 코딩 에이전트에게 서버 초기화 코드를 살펴보라고 요청하세요.",
        ],
        steps: [
          "호스트에 `createAgentGatewayServiceV1`, 공용 권한 검사 서비스인 `createAgentCapabilityAdmissionServiceV1`, `createAgentMcpGatewayV1`을 구성하세요. gateway와 mcp를 `createAgentStudioServerRuntimeV1`에 전달하고, 생성한 런타임을 `createBootstrap`에 넘기세요. 토큰과 커서 서명 키는 서버에서 관리합니다.",
          "배포할 프로젝트의 `nexpress.config.ts`에서 `agents.gateway.stdio`를 read로 설정하세요. 호스트의 `resolveSiteGatewaySettings`도 대상 사이트의 stdio 설정으로 read를 반환하도록 연결하세요.",
          "Agent Studio의 Connections → Gateway inbound에서 외부 접속 주체(principal)를 만드세요. 사이트 확인에는 `site:read`, 콘텐츠 목록 조회에는 `content:read`가 필요합니다. 필요한 권한을 선택하고 상한이 read인 stdio 서비스 토큰을 만료 기한과 함께 발급하세요. 토큰 값은 한 번만 표시되니 비밀 저장소에 보관하세요. 이 인증 정보가 접속할 사이트를 결정합니다.",
        ],
      },
      {
        id: "configure-client",
        title: "로컬 코딩 에이전트 연결하기",
        paragraphs: [
          "NexPress 프로젝트 루트에서 연결 도구가 생성할 파일을 먼저 확인하세요. Claude Code를 사용한다면 명령에서 codex를 claude로 바꾸세요.",
        ],
        code: { label: "Codex 연결 계획 확인", value: localPlan },
        steps: [
          "계획을 검토한 뒤 같은 명령 끝에 `--apply`를 붙여 실행하세요. 프로젝트에 MCP 클라이언트 설정과 NexPress Agent Skill이 추가됩니다.",
          "비밀 저장소의 토큰을 클라이언트 프로세스의 `NP_AGENT_SERVICE_TOKEN` 환경 변수로 전달한 뒤, 프로젝트에서 클라이언트를 시작하거나 다시 여세요. 클라이언트는 표준 입출력으로 통신하는 로컬 MCP 프로세스를 실행합니다.",
          "`codex mcp list` 또는 `claude mcp get nexpress`로 등록 여부를 확인하세요. 시작할 때 `MCP_STDIO_CREDENTIAL_REQUIRED`가 표시되면 클라이언트 프로세스에 환경 변수가 전달됐는지 확인하세요.",
        ],
      },
      {
        id: "inspect-site",
        title: "사이트를 직접 조회해 연결 확인하기",
        prompt:
          "어떤 사이트에 연결됐는지 확인해 줘. 누구나 볼 수 있게 발행한 글 제목을 세 개까지만 보여줘. 아직 글이 없으면 없다고 알려줘.",
        steps: [
          "서버가 제공하는 도구 목록을 확인하고, `inspect_site`가 있으면 실행해 달라고 요청하세요. 응답에 표시된 사이트가 작업하려는 프로젝트인지 확인하세요.",
          "`query_content`가 있다면 스키마에 표시된 컬렉션과 필드 이름으로 발행된 글 제목을 최대 세 개만 조회해 달라고 하세요. 새 사이트에는 발행된 글이 없어 결과가 비어 있을 수 있습니다.",
        ],
        check:
          "사이트 요약이 돌아오면 읽기 연결을 확인한 것입니다. 요청이 거부되면 운영자와 함께 해당 사이트의 Gateway 설정, 주체의 권한 범위, 토큰의 전송 방식과 만료 시간을 확인하세요.",
      },
      {
        id: "hosted-site",
        title: "HTTPS로 운영 사이트 연결하기",
        paragraphs: [
          "운영 사이트에서는 배포 설정과 사이트 설정 양쪽에서 `agents.gateway.mcpHttp`를 read로 설정하세요. 호스트에 Gateway, MCP, OAuth 서비스를 구성하고 전용 토큰 키와 ES256 서명 키, 사이트의 공식 HTTPS 주소를 준비하세요.",
        ],
        code: { label: "원격 등록 계획 확인 · 예시 주소를 사이트 주소로 변경", value: remotePlan },
        steps: [
          "사이트 주소와 사용할 클라이언트를 지정해 명령을 실행하세요. 출력된 리디렉션 URI를 그대로 사용해 Agent Studio에 공개 클라이언트를 등록하세요.",
          "같은 명령에 `--client-id`와 발급받은 공개 클라이언트 ID, `--apply`를 추가해 실행하세요. Codex에서는 `codex mcp login nexpress`를 실행하고, Claude Code에서는 `/mcp`를 열어 nexpress를 선택하세요.",
          "동의 화면에서 사이트와 권한 범위, read 모드를 확인하고 접근을 허용한 뒤 사이트를 다시 조회하세요. `/api/mcp`가 404를 반환하면 호스트 운영자와 함께 배포 및 사이트 설정, 공식 주소, 서비스 구성을 점검하세요.",
        ],
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
