import type { Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";

export const operator = {
  en: {
    title: "Diagnose queue delays and recover failed runs with Operator",
    description:
      "A growing queue can trigger an Operator diagnostic. When an individual Publisher review has failed, Operator can prepare a retry for that exact run. The diagnostic and the retry have different triggers and permissions.",
    prerequisite:
      "Use a site with a failed Runtime run you can inspect in Agent Studio. The host needs an Operator that can prepare executable plans, the approval service, Runtime retry controls and Operator review in Activity. The App host also requires `NP_REMOTE_OPS_MUTATIONS=1` to execute an approved plan.",
    prompt:
      "Check whether our site has the Operator planning, approval, retry and Activity services for a failed Publisher run. Use the run ID I provide to identify its final state and any existing retry request. Show me the target and expiry I should review, who can approve, and where I can verify the resulting run.",
    decisionPaths: [
      {
        title: "While the run is still open",
        body: "Runtime can retry an eligible provider call within the run’s limits. The same run continues without a staff decision.",
        link: "Check the original run",
        sectionId: "automatic",
      },
      {
        title: "After the run ends in failure",
        body: "Operator prepares a plan for that run. A staff member with site access and approval authority reauthenticates and approves the retry.",
        link: "Review a retry plan",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "automatic",
        title: "Check whether Runtime is already retrying",
        paragraphs: [
          "Open Activity in Agent Studio and select the Publisher run. If you see `waiting_retry`, Runtime can retry an eligible provider call after a delay, within the run’s call limit and budget. This happens under the same run ID without a new staff approval.",
          "In this example, Publisher stopped before drafting a change. Once Activity shows `failed` and a finish time, note the original run ID. Starting the review again now requires an Operator retry plan for that run.",
        ],
      },
      {
        id: "plan",
        title: "Prepare a retry for the original run",
        steps: [
          "Ask Operator to prepare `agent.run.retry` for the failed run ID on this site. Operator checks access to the target and whether the run is eligible for a retry.",
          "Open the original run in Activity. Under Runtime operation requests, select Review retry request. Check the operation, target run ID, plan checks and expiry in Approvals.",
        ],
        check:
          "Awaiting human approval means the plan is ready for a decision. The original run keeps its failure record.",
      },
      {
        id: "approve",
        title: "Have an authorized staff member approve this retry",
        paragraphs: [
          "A staff member with access to the site and target and the `admin.manage` permission decides whether to approve. Approval requires primary reauthentication on the staff account within the last five minutes. It authorizes one execution of this plan.",
          "When the configured Runtime executor resumes the approved request, NexPress rechecks the target, requester, approver, policy and available budget. If the target changes or the plan expires, prepare a fresh plan for review.",
        ],
      },
      {
        id: "verify",
        title: "Follow the new run to its result",
        steps: [
          "Return to the original run. Retry Run created means a new run entered the queue with the original task. Select Open retry Run to follow its progress.",
          "Check the new run’s final status and any ChangeSet it produced. Publisher can finish its review without a proposal if it finds no guide to update. If it drafts a change, the editor reviews that change separately before applying it.",
          "If Activity shows Outcome unconfirmed, inspect the existing operation before making another request. Replaying the same request preserves the recorded outcome and cannot create a duplicate retry run.",
        ],
      },
      {
        id: "queue",
        title: "Trigger a diagnostic when work piles up",
        paragraphs: [
          "On a pg-boss host with the Operator event source, event-enabled recipe and trigger connected, both the number of waiting jobs and their age must reach the configured thresholds. The event can then start a read-only diagnostic. Operator inspects the queue and can prepare a runbook for staff. A retry of an individual agent run needs its own run ID, final state and approved plan.",
          "Staff run the queue maintenance commands. Once the host starts a recovery monitor, it can record recovery when the combined count of due and active jobs falls and the selected queues have a fresh worker subscription. Check the individual Publisher run in Activity for its editorial result.",
        ],
      },
    ],
  },
  ko: {
    title: "Operator의 대기열 진단과 실패한 실행 복구",
    description:
      "대기 작업이 쌓이면 Operator의 자동 진단을 시작할 수 있습니다. 개별 Publisher 검토가 실패로 끝난 경우에는 해당 실행의 재시도 계획을 준비합니다. 두 상황에서 무엇이 자동으로 시작되고 어떤 실행에 승인이 필요한지 살펴봅니다.",
    prerequisite:
      "Agent Studio에서 실패한 Runtime 실행을 조회할 수 있는 사이트가 필요합니다. 호스트에는 실행할 계획을 준비하는 Operator, 승인 서비스, Runtime 재시도 기능, Activity의 Operator 기록 조회 기능이 연결되어 있어야 합니다. 승인된 계획을 실행하려면 App 호스트에 `NP_REMOTE_OPS_MUTATIONS=1`도 설정해야 합니다.",
    prompt:
      "우리 사이트에서 실패한 Publisher 실행의 재시도 계획을 준비하고 승인·실행한 뒤 Activity에서 조회할 수 있는지 확인해 줘. 내가 제공한 실행 ID로 최종 상태와 기존 재시도 요청을 찾아줘. 검토할 대상과 만료 시각, 승인할 수 있는 사람, 새 실행의 결과를 확인할 위치를 알려줘.",
    decisionPaths: [
      {
        title: "실행이 진행 중일 때",
        body: "Runtime은 재시도 가능한 모델 제공자 호출을 실행 한도 안에서 다시 보낼 수 있습니다. 같은 실행에서 처리하며 운영자 승인은 필요하지 않습니다.",
        link: "원래 실행 상태 확인하기",
        sectionId: "automatic",
      },
      {
        title: "실행이 실패로 끝났을 때",
        body: "Operator가 해당 실행의 재시도 계획을 준비합니다. 사이트 접근 권한과 승인 권한이 있는 운영자가 재인증한 뒤 건별로 승인합니다.",
        link: "재시도 계획 검토하기",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "automatic",
        title: "Runtime이 이미 재시도 중인지 확인하기",
        paragraphs: [
          "Agent Studio의 Activity에서 Publisher 실행을 여세요. `waiting_retry`가 표시되면 Runtime이 잠시 기다렸다가 재시도 가능한 모델 제공자 호출을 다시 보낼 수 있습니다. 같은 실행 ID에서 기존 호출 한도와 예산 안에서 처리하므로 별도 승인이 필요하지 않습니다.",
          "이 사례에서는 Publisher가 변경안을 만들기 전에 실행이 끝났습니다. 최종 상태가 `failed`이고 종료 시각이 기록되어 있다면 원래 실행 ID를 확인하세요. 이 검토를 다시 시작하려면 해당 실행에 대한 Operator 재시도 계획이 필요합니다.",
        ],
      },
      {
        id: "plan",
        title: "실패한 실행 한 건의 재시도 계획 준비하기",
        steps: [
          "Operator에게 이 사이트에서 실패한 실행 ID를 주고 `agent.run.retry` 계획을 준비해 달라고 하세요. Operator는 대상에 접근할 권한과 해당 실행을 재시도할 수 있는지 확인합니다.",
          "Activity에서 원래 실행을 여세요. Runtime operation requests의 Review retry request를 선택하면 Approvals에서 요청한 작업과 대상 실행 ID, 점검 결과, 만료 시각을 확인할 수 있습니다.",
        ],
        check:
          "Awaiting human approval은 계획이 준비되어 승인을 기다린다는 뜻입니다. 원래 실행에는 실패 기록이 남습니다.",
      },
      {
        id: "approve",
        title: "권한 있는 운영자가 건별 승인하기",
        paragraphs: [
          "해당 사이트와 대상 실행에 접근할 수 있고 `admin.manage` 권한을 가진 운영자가 승인 여부를 결정합니다. 승인하려면 최근 5분 이내에 운영진 계정의 기본 인증 수단으로 재인증한 기록이 있어야 합니다. 승인은 이번 계획 한 건을 한 번 실행할 권한을 부여합니다.",
          "호스트에 연결된 Runtime 실행기가 승인된 요청을 이어서 처리할 때 NexPress는 대상, 요청자와 승인자의 권한, 정책, 남은 예산을 다시 확인합니다. 대상이 바뀌었거나 계획이 만료되었다면 새 계획을 준비해 검토하세요.",
        ],
      },
      {
        id: "verify",
        title: "새 실행에서 작업 결과 확인하기",
        steps: [
          "원래 실행으로 돌아가세요. Retry Run created가 보이면 같은 작업을 맡은 새 실행이 대기열에 들어간 것입니다. Open retry Run을 선택해 진행 상황을 확인하세요.",
          "새 실행의 최종 상태와 생성된 ChangeSet을 확인하세요. 수정할 글이 없다면 Publisher는 변경안 없이 검토를 마칠 수 있습니다. 변경안을 만들었다면 편집자가 적용 전에 그 내용을 별도로 검토합니다.",
          "Outcome unconfirmed가 표시되면 새 요청을 보내기 전에 기존 작업 기록부터 확인하세요. 같은 요청을 다시 보내도 기록된 결과를 유지하며 새 실행이 중복 생성되지 않습니다.",
        ],
      },
      {
        id: "queue",
        title: "작업이 밀릴 때 자동 진단 시작하기",
        paragraphs: [
          "pg-boss 호스트에 Operator 이벤트 소스, 이벤트를 지원하는 레시피와 트리거를 연결하면 대기 작업 수와 대기 시간이 모두 기준에 도달할 때 읽기 전용 진단을 시작할 수 있습니다. Operator가 대기열을 점검하고 운영자가 따를 조치 절차를 준비합니다. 개별 에이전트 실행을 재시도하려면 해당 실행의 ID와 최종 상태를 확인하고 별도 계획을 승인받아야 합니다.",
          "대기열 관리 명령은 운영자가 실행합니다. 호스트에서 회복 관찰을 시작한 뒤, 처리할 시각이 된 작업과 실행 중인 작업의 합이 줄고 담당 워커가 해당 큐를 구독 중이라는 최근 기록이 확인되면 회복으로 기록합니다. Publisher가 가이드 검토를 마쳤는지는 Activity에서 해당 실행을 열어 확인하세요.",
        ],
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
