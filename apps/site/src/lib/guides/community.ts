import type { Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";

const verifyModeration = [
  'TEST_DATABASE_URL="${TEST_DATABASE_URL:?}" \\',
  "pnpm --filter @nexpress/web exec vitest run --config vitest.config.ts --maxWorkers=1 \\",
  "  tests/spam-adapter.integration.test.ts \\",
  "  tests/profanity-adapter.integration.test.ts \\",
  "  tests/agent-incident-comment-report.integration.test.ts \\",
  "  tests/agent-moderator-assessment.integration.test.ts \\",
  "  tests/agent-automatic-quarantine.integration.test.ts",
].join("\n");

export const community = {
  en: {
    title: "Automate community moderation",
    description:
      "Screen new comments, review reports alongside related comments, and let an approved policy quarantine repeated links. Follow one comment through automatic recovery and see when a moderator must approve a response.",
    prerequisite:
      "Start with a NexPress site that accepts member comments and reports. The host configures the comment filters, the Moderator runtime and automatic quarantine separately. The default comment filters pass submissions through.",
    prompt:
      "Inspect our NexPress host and list which comment filters, incident collectors, Moderator triggers and expiry jobs are installed. For a repeated-link incident, show the conditions for automatic quarantine, the cases staff must approve, and the evidence that a pending comment returns to pending after expiry. Use the repository tests to verify the behavior before proposing changes to our live policy.",
    decisionPaths: [
      {
        title: "Under an approved policy",
        body: "The host can quarantine a comment in a repeated-link incident when it matches the approved domain policy. At expiry, it checks the content version and can restore the original state.",
        link: "Check the automatic quarantine conditions",
        sectionId: "quarantine",
      },
      {
        title: "With individual staff approval",
        body: "If a case calls for action outside the automatic policy, staff can propose an eligible target. A second reviewer approves the exact quarantine or restore plan before execution.",
        link: "Follow the staff approval path",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "prepare",
        title: "Screen comments before publication",
        steps: [
          "At host startup, register your profanity and spam adapters with `setProfanityAdapter` and `setSpamAdapter` from `@nexpress/core/community`. The comment write path checks profanity first, then spam if the comment is still eligible.",
          "A rejection prevents submission. Otherwise, a flag holds the comment as `pending`, and two passes make it visible. An adapter error or an invalid verdict counts as a flag.",
        ],
        check:
          "Submit a test comment that your adapter flags. It should have status `pending` and be absent from the public discussion. This is its starting state for the recovery example below.",
      },
      {
        id: "report",
        title: "Group comments and reports into an incident",
        paragraphs: [
          "Connect the comment and report observers. Pair `createAgentModeratorCombinedCommentCollectorV1` with `npResolveAgentModeratorCombinedCommentEvidenceV1` from `@nexpress/core/agents`. Have the host run the collector after the observation window closes.",
          "For example, three members post five comments linking to the same domain within ten minutes. A reader reports one visible comment. For a detector configured with those thresholds, the five distinct comments and their authors supply the evidence for one incident. More reports on the same comment still count as one target.",
        ],
      },
      {
        id: "evidence",
        title: "Run a read-only Moderator assessment",
        steps: [
          "Install the read-only assessment profile (`moderator.semantic-assessment`), connect its provider and model, and set delegated read permissions and a budget. Activate the reviewed agent version and register an event or schedule trigger to run it automatically. A manual trigger also allows staff to start a review.",
          "In Agent Studio, open the incident and read the assessment alongside the evidence it covered. Moderator can classify the material as spam, abuse, benign or uncertain. Its capabilities here are `incident.get` and `incident.list`. The assessment leaves visibility unchanged.",
        ],
        check:
          "A spam assessment gives staff a finding to review. Automatic quarantine makes its own decision using the approved rule and current evidence.",
      },
      {
        id: "quarantine",
        title: "Quarantine under a preapproved domain policy",
        paragraphs: [
          "Use this path for a reviewed blocked domain. The policy is approved for a particular site, version and locale. Once qualified, it can authorize individual quarantines without another staff decision.",
        ],
        steps: [
          "For each policy version and locale, have reviewers check at least 1,000 predicted positives and 1,000 legitimate hard negatives. Observe the rule in production for at least 14 days without enforcing it. Qualification requires precision of at least 99.5% and a one-sided 95% Wilson lower bound of at least 99.0%.",
          "Pass the exact versioned deployment, its approval and revocation verifier, and the target locale reader to `createAgentAutomaticQuarantineAuthorityV1`. Supply the resulting authority to the moderation service as `automaticQuarantine`. Configure permitted collections and principals, hourly and active quarantine limits, the expiry period and a working recovery job.",
          "When the host calls `moderation.automatic.invoke` in `quarantine` mode, it rechecks the domain, distinct targets and authors, evidence age, locale and current target version. Current permissions, policy, budget and limits must all allow the action and eventual recovery.",
        ],
        check:
          "For a matching comment, the status changes to `hidden`. The action records the policy authorization and an expiry. If a condition fails, the automatic request is blocked.",
      },
      {
        id: "restore",
        title: "Restore the original state at expiry",
        paragraphs: [
          "Register `createAgentAutomaticQuarantineExpiryProcessorV1` with your host’s durable scheduler and supply current authorization for the site. When the quarantine expires, the job checks the recorded target version and permission to restore before applying the original state.",
          "A comment that was visible becomes visible again. The comment flagged at submission started as `pending`, so it returns to `pending`. If the target has changed or permission has lapsed, the job reports the blocked item and preserves its quarantine for investigation.",
        ],
      },
      {
        id: "approve",
        title: "When staff must approve an action",
        paragraphs: [
          "Suppose the links point to a domain outside the approved policy, or several reports all concern one comment. Staff can inspect the incident and take no action. If an eligible target needs quarantine, or an operator needs to restore it manually, use the installed Studio response workflow.",
        ],
        steps: [
          "In Response plans, the requester selects the current target and prepares a quarantine or restoration plan. A different authorized staff member reviews the scope and approves the plan. Approval alone leaves the comment in its current state.",
          "The requester executes the approved plan and checks the result in the action record and the discussion. Manual restoration requires a fresh restoration plan and its own approval.",
        ],
      },
      {
        id: "verify",
        title: "Verify both decision paths",
        paragraphs: [
          "From a built NexPress repository checkout, run the examples against a dedicated test PostgreSQL instance. Export `TEST_DATABASE_URL` for an account that can create disposable databases. The tests use simulated model and policy decisions.",
        ],
        code: { label: "Run the moderation integration tests", value: verifyModeration },
        check:
          "Confirm the suites ran. Inspect the assertions for read-only assessment, quarantine with no per-case approval, expiry back to pending and a blocked attempt outside policy. A production policy still needs its own reviewed evidence.",
      },
    ],
  },
  ko: {
    title: "커뮤니티 검토와 격리 자동화하기",
    description:
      "새 댓글을 등록할 때 검사하고, 신고가 들어오면 관련 댓글과 함께 검토하세요. 사전에 승인한 정책으로 반복 링크를 자동 격리하는 조건과 만료 후 복구 과정, 운영자의 개별 승인이 필요한 경우를 살펴봅니다.",
    prerequisite:
      "회원이 댓글을 작성하고 신고할 수 있는 NexPress 사이트를 준비하세요. 댓글 검사 어댑터, Moderator 실행 환경, 자동 격리 서비스는 호스트에서 각각 연결합니다. 새 사이트의 기본 검사 어댑터는 댓글을 통과시킵니다.",
    prompt:
      "우리 NexPress 호스트에 연결된 댓글 필터, 사건 수집기, Moderator 트리거, 만료 복구 작업을 확인해 줘. 반복 링크 사건을 예로 들어 자동 격리 조건과 운영자 승인이 필요한 경우를 설명해 줘. 대기 중이던 댓글이 격리 만료 후 다시 대기로 돌아가는지도 저장소 테스트에서 확인하고, 그 결과를 바탕으로 운영 정책 변경안을 제안해 줘.",
    decisionPaths: [
      {
        title: "미리 승인한 정책으로 처리",
        body: "차단 도메인이 반복되고 정책 조건을 충족하면 호스트가 격리할 수 있습니다. 기간이 만료되면 콘텐츠 버전을 확인한 뒤 격리 전 상태로 복구합니다.",
        link: "자동 격리 조건 확인하기",
        sectionId: "quarantine",
      },
      {
        title: "운영자가 건별로 승인",
        body: "자동 정책 범위를 벗어난 사례에 조치가 필요하면 운영자가 대상과 조치 내용을 정해 제안합니다. 다른 운영자가 해당 격리 또는 복구 계획을 승인한 뒤 실행합니다.",
        link: "건별 승인 절차 보기",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "prepare",
        title: "등록 시점에 댓글 검사하기",
        steps: [
          "호스트가 시작할 때 `@nexpress/core/community`의 `setProfanityAdapter`와 `setSpamAdapter`로 비속어·스팸 검사기를 등록하세요. 댓글을 작성하면 먼저 비속어를 검사하고, 거부되지 않은 댓글은 스팸 검사로 넘어갑니다.",
          "거부 판정이 하나라도 나오면 등록을 거절합니다. 그 외에는 검토 표시가 하나라도 있으면 `pending` 상태로 보류하고, 두 검사를 모두 통과하면 공개합니다. 검사기 오류나 잘못된 판정은 검토 표시로 처리합니다.",
        ],
        check:
          "검토 표시가 붙도록 만든 테스트 댓글을 등록하세요. 상태는 `pending`이고 공개 댓글 목록에서는 보이지 않아야 합니다. 아래 복구 예시에서는 이 댓글의 원래 상태를 확인합니다.",
      },
      {
        id: "report",
        title: "관련 댓글과 신고를 사건으로 묶기",
        paragraphs: [
          "댓글과 신고를 기록하는 관찰자를 연결하세요. `@nexpress/core/agents`의 수집기 `createAgentModeratorCombinedCommentCollectorV1`에 맞는 증거 확인 함수는 `npResolveAgentModeratorCombinedCommentEvidenceV1`입니다. 관찰 구간이 끝나면 호스트가 수집기를 실행하도록 구성하세요.",
          "예를 들어 10분 동안 회원 3명이 같은 도메인의 링크를 담은 댓글 5개를 올리고, 독자 한 명이 그중 공개된 댓글 하나를 신고했다고 가정해 보세요. 탐지 기준을 이렇게 설정했다면 서로 다른 댓글 5개와 작성자들이 사건 하나의 근거가 됩니다. 같은 댓글에 신고가 더 들어와도 대상 수는 하나입니다.",
        ],
      },
      {
        id: "evidence",
        title: "Moderator로 사건 자동 검토하기",
        steps: [
          "읽기 전용 평가 프로필(`moderator.semantic-assessment`)을 설치하고 모델 제공자와 모델, 위임할 읽기 권한, 예산을 설정하세요. 검토한 에이전트 버전을 활성화하고 이벤트 또는 예약 트리거를 등록하면 자동으로 평가합니다. 수동 트리거를 등록해 운영자가 검토를 시작할 수도 있습니다.",
          "Agent Studio에서 사건을 열어 평가와 그 근거를 함께 확인하세요. Moderator는 스팸, 악용, 정상, 판단 유보로 분류할 수 있습니다. 이 평가에 주어진 권한은 `incident.get`과 `incident.list`이며 댓글의 공개 상태는 그대로 유지됩니다.",
        ],
        check:
          "스팸 평가는 운영자가 검토할 판단 근거입니다. 자동 격리 여부는 별도로 승인한 규칙과 실행 시점의 증거로 결정합니다.",
      },
      {
        id: "quarantine",
        title: "사전 승인한 도메인 정책으로 자동 격리하기",
        paragraphs: [
          "운영팀이 차단 대상으로 검토한 도메인에 이 경로를 사용하세요. 특정 사이트·정책 버전·언어에 대해 검증과 승인을 마치면, 조건을 충족한 대상은 건마다 승인을 받을 필요 없이 격리할 수 있습니다.",
        ],
        steps: [
          "정책 버전과 언어별로 격리 대상으로 예측한 사례 1,000건 이상과 오인하기 쉬운 정상 사례 1,000건 이상을 사람이 검토하세요. 운영 환경에서 실제 조치 없이 최소 14일 동안 규칙을 관찰해야 합니다. 검토 결과의 정밀도는 99.5% 이상이고 단측 95% 윌슨 신뢰구간의 하한은 99.0% 이상이어야 합니다.",
          "버전이 고정된 배포 정책, 해당 버전의 승인·철회 여부를 확인하는 함수, 대상 콘텐츠의 언어를 읽는 함수를 `createAgentAutomaticQuarantineAuthorityV1`에 전달하세요. 반환값을 검토·격리 서비스의 `automaticQuarantine`에 연결하세요. 허용할 컬렉션과 실행 주체, 시간당·동시 격리 한도와 만료 시간을 설정하고 만료 복구 작업도 가동하세요.",
          "호스트가 `moderation.automatic.invoke`를 `quarantine` 모드로 호출하면 차단 도메인, 서로 다른 대상과 작성자 수, 증거의 유효 기간, 언어와 대상의 현재 버전을 다시 확인합니다. 현재 권한·정책·예산·실행 한도가 격리를 허용하고 만료 시 복구할 수 있어야 합니다.",
        ],
        check:
          "조건에 맞는 댓글은 `hidden`으로 바뀝니다. 어떤 정책으로 격리했는지와 만료 시각이 기록됩니다. 조건을 하나라도 충족하지 못하면 자동 격리를 실행하지 않습니다.",
      },
      {
        id: "restore",
        title: "만료 시 격리 전 상태로 복구하기",
        paragraphs: [
          "호스트의 작업 스케줄러에 `createAgentAutomaticQuarantineExpiryProcessorV1`을 등록하고 해당 사이트에서 유효한 실행 권한을 연결하세요. 만료 복구 작업은 격리 당시 기록한 대상 버전과 현재 복구 권한을 확인한 뒤 원래 상태를 적용합니다.",
          "격리 전 공개된 댓글은 다시 공개됩니다. 등록 검사에서 보류됐던 예시 댓글은 원래 상태인 `pending`으로 돌아갑니다. 대상이 변경됐거나 권한이 만료됐다면 복구 작업은 처리하지 못한 항목을 알리고 격리를 유지합니다.",
        ],
      },
      {
        id: "approve",
        title: "운영자의 개별 승인이 필요한 경우",
        paragraphs: [
          "링크의 도메인이 승인된 정책 범위 밖에 있거나, 여러 신고가 모두 한 댓글을 가리키는 경우를 생각해 보세요. 운영자는 근거를 보고 조치 없이 마칠 수 있습니다. 대응 가능한 대상을 격리하기로 했거나 수동 복구가 필요하다면 사이트에 연결한 Studio의 대응 계획을 사용하세요.",
        ],
        steps: [
          "요청자가 Response plans에서 현재 대상을 선택해 격리 또는 복구 계획을 만듭니다. 승인 권한이 있는 다른 운영자가 대상과 조치 범위를 검토한 뒤 승인합니다. 승인 직후에도 댓글 상태는 그대로입니다.",
          "요청자가 승인된 계획을 실행하고 실행 기록과 게시판에서 결과를 확인하세요. 수동으로 복구할 때는 새 복구 계획을 만들어 별도 승인을 받습니다.",
        ],
      },
      {
        id: "verify",
        title: "자동 처리와 승인 조건 검증하기",
        paragraphs: [
          "빌드해 둔 NexPress 소스 저장소의 루트에서 실습 전용 PostgreSQL을 대상으로 실행하세요. 임시 데이터베이스를 만들 수 있는 계정의 접속 주소를 `TEST_DATABASE_URL` 환경 변수로 설정합니다. 테스트는 모델 응답과 정책 승인 결정을 모의합니다.",
        ],
        code: { label: "커뮤니티 검토·격리 통합 테스트 실행", value: verifyModeration },
        check:
          "각 테스트가 실행됐는지 확인하세요. 평가 후 댓글 상태 유지, 개별 승인 없는 격리, 만료 후 검토 대기 복구, 정책 범위 밖의 격리 차단을 검증합니다. 실제 사이트의 정책 승인에는 운영 데이터 검토 결과가 필요합니다.",
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
