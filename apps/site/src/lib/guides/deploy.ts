import { type Locale } from "@/lib/locales";
import { type GuideArticle } from "./article";

const plan = "pnpm run deploy:plan -- --target vercel --brief --no-color";
const migrationStatus = "pnpm db:migrate -- --status --json";
const releaseChecks = [
  "pnpm run ops:preflight -- --target vercel --brief --no-color",
  "pnpm --silent run ops:release -- check --target vercel --json",
].join(" &&\n");
const verify = 'pnpm --silent run ops:release -- verify --url "$SITE_URL" --json';

export const deploy = {
  en: {
    title: "Deploy with a coding agent",
    description:
      "Give your agent a working site and a target host. It can plan the release, find missing configuration and check the live site. You decide when to change the production database and move traffic.",
    prerequisite:
      "Open the project created by create-nexpress. Have a target host, a production PostgreSQL database and access to the host’s environment settings.",
    prompt:
      "Prepare this NexPress project for release. Ask which host and production origin to use, then run its deploy plan. List the required setting names, storage and worker arrangements, pending database changes and backup evidence. Show me the rollback steps and anything that needs my decision. Wait for my approval before applying production migrations or promoting traffic. After promotion, check the live URL and give me the release report with any follow-up work.",
    sections: [
      {
        id: "target",
        title: "Choose the release target",
        paragraphs: [
          "Run the plan from the generated project root. This example uses Vercel. Substitute railway, render, fly or docker for your host everywhere you see vercel.",
          "Ask the agent to walk through the plan’s “Start here” action. For Vercel, import the generated site repository and use `pnpm build`. For a container host, the project includes `docker/Dockerfile`.",
        ],
        code: { label: "Show the host plan", value: plan },
      },
      {
        id: "runtime",
        title: "Prepare the production environment",
        steps: [
          "In the host’s secret settings, supply `DATABASE_URL`, a stable `NP_SECRET` of at least 32 random characters and `SITE_URL` set to your public HTTPS origin. Give the agent setting names and access to check results. Keep secret values in the host.",
          "On Vercel or across multiple instances, use shared media storage. For the S3 adapter, set `NP_STORAGE_ADAPTER=s3`, `NP_S3_BUCKET` and `NP_S3_REGION`, and grant the runtime access to the bucket. A single persistent server can use a backed-up volume for local uploads.",
          "For queued work such as email delivery, plan a long-running worker with `NP_ENABLE_JOBS=1`. On Vercel, host that process separately. If you use scheduled publishing, configure the scheduler token and the host’s cron delivery.",
        ],
      },
      {
        id: "migrations",
        title: "Review the database change",
        paragraphs: [
          "Use a trusted CI job or shell connected to the intended production database. Ask the agent to inspect the migration status and pending SQL, then explain which tables or data would change and whether the previous app version would still work.",
          "Take a database backup and record the artifact with `ops:backup`. The release check reads its manifest. Confirm how to restore the database and uploaded media. Once you approve the SQL and recovery plan, run `pnpm db:migrate` against the same database and repeat the status check.",
        ],
        code: { label: "Inspect migrations before applying them", value: migrationStatus },
        check: "The target database has no pending migrations or unexplained drift.",
      },
      {
        id: "release",
        title: "Check readiness and promote",
        paragraphs: [
          "Run these checks with the production configuration. Ask the agent to summarize the target, backup status and any blockers. The brief preflight output gives a next command for each blocked step. Address that step and rerun the checks.",
          "Review the JSON release report. When it is ready, use your host’s deployment or promotion action for the approved revision. Save the report and revision together for the next operator.",
          "For a newly migrated database, an operator can create its first administrator from the project shell with `pnpm run seed:admin`. Enter the account details at the prompts, then sign in at `/admin`.",
        ],
        code: { label: "Check the release candidate", value: releaseChecks },
      },
      {
        id: "live-checks",
        title: "Verify the live site and hand it over",
        paragraphs: [
          "From a shell with the production environment and `SITE_URL` exported, ask the agent to verify the release. The URL supplies the live health check. Jobs, storage and plugin checks also use the project environment.",
          "Confirm that `/api/health/ready` returns HTTP 200, open a published page and load one of its media files. If readiness returns 503, keep the failed instance out of traffic. If you have already promoted it, route back to a healthy revision compatible with the current schema. Database recovery is a separate operator decision.",
        ],
        code: { label: "Collect post-deploy evidence", value: verify },
        check:
          "Hand over the live URL, deployed revision, release report and any unresolved checks.",
      },
    ],
  },
  ko: {
    title: "코딩 에이전트와 배포하기",
    description:
      "로컬에서 만든 사이트와 배포할 호스트를 알려주세요. 에이전트가 배포 순서를 짜고 빠진 설정을 찾은 뒤 실제 사이트까지 점검합니다. 운영 데이터베이스를 변경하고 트래픽을 전환할 시점은 운영자가 결정합니다.",
    prerequisite:
      "create-nexpress로 만든 프로젝트를 여세요. 배포할 호스트, 운영용 PostgreSQL, 호스트의 환경 설정에 접근할 권한이 필요합니다.",
    prompt:
      "이 NexPress 프로젝트의 배포를 준비해 줘. 어느 호스트와 운영 도메인을 쓸지 먼저 물어보고 해당 호스트의 배포 계획을 실행해 줘. 필요한 환경 변수 이름, 미디어 저장 방식, 워커 구성, 적용할 데이터베이스 변경과 백업 확인 결과를 정리해 줘. 이전 버전으로 돌아가는 절차와 내가 결정할 사항도 알려줘. 운영 마이그레이션과 트래픽 전환은 내 승인을 기다려 줘. 배포 후에는 실제 주소를 점검하고 배포 보고서와 남은 작업을 알려줘.",
    sections: [
      {
        id: "target",
        title: "배포할 호스트 선택하기",
        paragraphs: [
          "생성한 프로젝트의 루트에서 배포 계획을 확인하세요. 예시는 Vercel 기준입니다. 다른 호스트를 쓴다면 아래 명령의 vercel을 railway, render, fly 또는 docker로 바꾸세요.",
          "계획에 나오는 ‘Start here’ 항목부터 에이전트와 진행하세요. Vercel이라면 생성한 사이트의 저장소를 가져오고 빌드 명령으로 `pnpm build`를 사용합니다. 컨테이너 호스트용 Dockerfile은 프로젝트의 `docker/Dockerfile`에 있습니다.",
        ],
        code: { label: "호스트별 배포 계획 확인", value: plan },
      },
      {
        id: "runtime",
        title: "운영 환경 준비하기",
        steps: [
          "호스트의 보안 설정에 `DATABASE_URL`과 무작위 문자 32자 이상의 고정된 `NP_SECRET`을 입력하고, `SITE_URL`에는 공개할 HTTPS 주소를 지정하세요. 에이전트에는 설정 이름과 점검 결과를 공유하고 비밀값은 호스트에서 관리하세요.",
          "Vercel이나 인스턴스가 여러 개인 환경에서는 공유 미디어 저장소를 쓰세요. S3 어댑터라면 `NP_STORAGE_ADAPTER=s3`, `NP_S3_BUCKET`, `NP_S3_REGION`을 설정하고 앱이 버킷에 접근할 권한을 부여하세요. 단일 서버에서는 백업하는 영구 볼륨에 업로드 파일을 보관할 수 있습니다.",
          "메일 발송처럼 대기열을 사용하는 작업에는 `NP_ENABLE_JOBS=1`을 설정한 상시 워커를 준비하세요. Vercel에서는 이 프로세스를 별도 호스트에 둡니다. 예약 발행을 사용한다면 스케줄러 토큰을 설정하고 호스트의 cron이 예약 발행 경로를 호출하도록 구성하세요.",
        ],
      },
      {
        id: "migrations",
        title: "데이터베이스 변경 검토하기",
        paragraphs: [
          "대상 운영 데이터베이스에 연결된 CI 작업이나 신뢰할 수 있는 셸을 사용하세요. 에이전트에게 마이그레이션 상태와 미적용 SQL을 읽고, 어떤 테이블이나 데이터가 달라지는지, 이전 앱 버전도 계속 동작하는지 설명해 달라고 하세요.",
          "데이터베이스를 백업하고 `ops:backup`으로 백업 파일을 등록하세요. 배포 점검에서 이 기록을 확인합니다. 데이터베이스와 업로드 파일의 복구 방법까지 확인하세요. SQL과 복구 계획을 승인한 뒤 같은 데이터베이스에 `pnpm db:migrate`를 실행하고 상태를 다시 확인하세요.",
        ],
        code: { label: "적용 전 마이그레이션 상태 확인", value: migrationStatus },
        check:
          "대상 데이터베이스에 미적용 마이그레이션이나 설명되지 않은 이력 차이가 없어야 합니다.",
      },
      {
        id: "release",
        title: "준비 상태 확인 후 배포하기",
        paragraphs: [
          "운영 환경 설정으로 다음 점검을 실행하세요. 에이전트에게 배포 대상, 백업 상태, 배포를 막는 항목을 요약해 달라고 하세요. 사전 점검이 막히면 해당 단계의 next 명령을 확인하고 원인을 해결한 뒤 다시 점검하세요.",
          "JSON 배포 보고서에서 ready 상태를 확인하세요. 호스트의 배포 또는 트래픽 전환 기능으로 승인한 버전을 공개하세요. 다음 운영자가 확인할 수 있게 보고서와 배포한 버전을 함께 보관하세요.",
          "새 데이터베이스를 처음 배포한다면 운영자가 프로젝트 셸에서 `pnpm run seed:admin`으로 첫 관리자 계정을 만들 수 있습니다. 안내에 따라 계정 정보를 입력한 뒤 `/admin`에 로그인하세요.",
        ],
        code: { label: "배포할 버전 점검", value: releaseChecks },
      },
      {
        id: "live-checks",
        title: "공개 사이트 확인하고 운영 인계하기",
        paragraphs: [
          "운영 환경 변수와 `SITE_URL`을 설정한 셸에서 에이전트에게 배포 결과를 검증해 달라고 하세요. 상태 확인에는 실제 사이트 주소를, 작업 대기열·저장소·플러그인 점검에는 프로젝트의 운영 설정도 사용합니다.",
          "`/api/health/ready`가 HTTP 200을 반환하는지 확인하고 발행된 페이지와 미디어 파일 하나를 열어 보세요. 503이면 해당 인스턴스로 트래픽을 보내지 마세요. 이미 전환했다면 현재 스키마와 호환되는 정상 버전으로 트래픽을 돌리세요. 데이터베이스를 복원할지는 운영자가 별도로 결정합니다.",
        ],
        code: { label: "배포 후 검증 결과 수집", value: verify },
        check: "공개 주소, 배포 버전, 배포 보고서, 확인이 더 필요한 항목을 인계하세요.",
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
