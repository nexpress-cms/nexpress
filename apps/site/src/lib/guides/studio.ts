import { pagePath, type Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";

export const studio = {
  en: {
    title: "Operate your site with Agent Studio",
    description:
      "Set the limits for your agents, then give Publisher an editorial job. It can find a guide missing a search description and prepare an edit for your team to review.",
    prerequisite:
      "Sign in to the site's Admin with `admin.manage`. Policy comparison needs the Runtime Studio service. For the Publisher walkthrough, the host also needs the Runtime, the Publisher recipe and document reader, and the ChangeSet, preview, approval and Activity services.",
    prompt:
      "Find one older public guide in the selected collection that is missing a search description. Draft a one-sentence description using only what the guide covers. Keep the title, body and publication status unchanged. Prepare a ChangeSet and preview for editorial review. If you find no suitable guide, finish without a proposal.",
    sections: [
      {
        id: "prepare",
        title: "Give Publisher a collection to review",
        steps: [
          "Open `/admin/agents` on the site you want to manage. In Connections, confirm the provider connection the team intends to use. If a service is unavailable, ask the person maintaining the host to check its installation.",
          "Under Agents, choose Create Agent, then Use Publisher content review setup. Select the collection containing your guides, set the age threshold and limit the first batch to one document.",
          "Choose the provider and model, delegate a staff identity with access to the collection and save the draft. Check Policies and Budgets. This recipe needs `sensitive-approved` provider data access even when it reviews public documents.",
        ],
      },
      {
        id: "policy",
        title: "Compare a community policy before activation",
        paragraphs: [
          "With Runtime Studio installed, a site administrator with `admin.manage` can open Policies, select a policy version and choose Simulate policy. Expand the advise and guarded cases in the same report. Studio compares four autonomy modes against the effective policy limits using fixed examples.",
          "Suppose the policy allows guarded quarantine and restoration, permits reversible automatic actions and sets quiet hours from 00:00 to 06:00 UTC. In advise mode the policy permits reading and proposing. In guarded mode it also permits an automatic action when all the operational requirements are met. The quiet window includes 00:00 and ends at 06:00. It blocks new automatic quarantines during that window.",
          "A simulation checks policy rules without activating a version, spending a budget or changing a comment. For live automatic quarantine the host needs an approved rule for that site and language, matching evidence and a working recovery job. It checks current permissions and limits on each request. If staff opt to quarantine a comment through the manual workflow, a different authorized reviewer must approve the requester's plan.",
        ],
        reference: {
          label: "Follow a reported comment through quarantine and recovery",
          href: `${pagePath("en", "community")}#quarantine`,
        },
      },
      {
        id: "limits",
        title: "Set spending limits and decide what to pause",
        steps: [
          "In Budgets, check the deployment ceiling and set the site limits. In each agent's configuration you can narrow those limits, for example by capping model calls per run or tokens per UTC day. If usage is unknown, resolve the missing measurement before relying on a remaining balance.",
          "To pause one agent, open its configuration. For a site-wide stop, use Emergency pause site Runtime in Budgets. It stops admission of new work and provider calls while in-flight deterministic work reaches a safe stopping point. An authorized administrator checks current readiness before resuming.",
        ],
      },
      {
        id: "delegate",
        title: "Run the first editorial review",
        steps: [
          "Open the saved Agent and select Review effective configuration. Check the version, scope and budget, register a manual trigger during activation and confirm that the reviewed version is active.",
          "Select Run now and paste the editorial request from this guide into Run goal. Submit it once, then use View activity to follow the Run.",
        ],
        check:
          "Publisher can prepare one ChangeSet for the Run. If no eligible document needs a change, the Run can finish without a proposal.",
      },
      {
        id: "review",
        title: "Decide whether the edit is ready",
        paragraphs: [
          "Open the linked ChangeSet from the Run, or find it under ChangeSets. Compare the proposed description with the article itself. Does it accurately tell a reader what they will learn?",
        ],
        steps: [
          "Check the target document, changed fields, validation result and preview. If the preview is pending or unavailable, investigate its status before deciding.",
          "Choose Request approval for the apply operation. In Approvals, the authorized reviewer checks the exact plan, reauthenticates when prompted, and approves or rejects the request.",
          "After approval, an authorized operator returns to the ChangeSet and selects Apply approved plan. If the document or plan has changed, reload it and review the current version.",
        ],
      },
      {
        id: "verify",
        title: "Check what reached the site",
        paragraphs: [
          "From the ChangeSet, select View related runs. Open the execution Action in Activity and check its verification result. Record the Run and ChangeSet IDs so the next editor can follow the edit from proposal to outcome.",
          "If the outcome is uncertain, inspect the existing Action before submitting another request. If Run now is unavailable the next time you delegate work, check the active version, its manual trigger and the installed recipe.",
        ],
      },
    ],
  },
  ko: {
    title: "Agent Studio로 사이트 운영하기",
    description:
      "에이전트의 운영 범위를 정한 뒤 Publisher에게 편집 작업을 맡기세요. Publisher가 검색 설명이 빠진 가이드를 찾아 수정안을 준비하면 편집팀이 반영 여부를 결정합니다.",
    prerequisite:
      "`admin.manage` 권한이 있는 운영진 계정으로 해당 사이트의 Admin에 로그인하세요. 정책 비교에는 Runtime Studio 서비스가 필요합니다. Publisher 실습에는 호스트에 Runtime, Publisher 레시피와 문서 읽기 기능, ChangeSet·미리보기·승인·Activity 서비스도 설치되어 있어야 합니다.",
    prompt:
      "선택한 컬렉션에서 검색 설명이 빠진 오래된 공개 가이드 한 편을 찾아줘. 본문에서 실제로 다루는 내용만 사용해 검색 설명을 한 문장으로 작성해줘. 제목과 본문, 발행 상태는 그대로 두고 편집팀이 검토할 ChangeSet과 미리보기를 준비해줘. 조건에 맞는 가이드가 없으면 변경안을 만들지 않고 마쳐줘.",
    sections: [
      {
        id: "prepare",
        title: "Publisher가 검토할 컬렉션 정하기",
        steps: [
          "운영할 사이트의 `/admin/agents`를 여세요. Connections에서 팀이 사용할 모델 제공자의 연결 상태를 확인하세요. 서비스를 사용할 수 없다고 표시되면 호스트 담당자에게 설치 상태를 확인해 달라고 요청하세요.",
          "Agents에서 Create Agent를 누른 뒤 Use Publisher content review setup을 선택하세요. 가이드가 있는 컬렉션과 검토 대상이 될 글의 경과 일수를 정하고, 처음에는 한 번에 한 문서만 선택하도록 설정하세요.",
          "모델 제공자와 모델을 선택하고, 해당 컬렉션에 접근할 수 있는 운영진 계정의 권한을 위임한 뒤 초안을 저장하세요. Policies와 Budgets에서 데이터 정책과 예산을 확인하세요. 공개 문서를 다루더라도 모델 제공자에게 데이터를 전달하려면 `sensitive-approved` 등급이 허용되어야 합니다.",
        ],
      },
      {
        id: "policy",
        title: "활성화하기 전에 커뮤니티 정책 비교하기",
        paragraphs: [
          "Runtime Studio가 설치된 사이트에서 `admin.manage` 권한을 가진 관리자가 Policies를 엽니다. 정책 버전을 선택하고 Simulate policy를 누르세요. 같은 결과에서 advise와 guarded를 펼칩니다. Studio는 고정된 예시로 네 가지 자율 모드와 해당 사이트에 적용되는 정책 한도를 비교합니다.",
          "격리·복구에 guarded 모드를 허용하고, 되돌릴 수 있는 조치만 자동화하며, UTC 00:00부터 06:00까지 자동 격리를 제한하는 정책을 예로 들어 보세요. advise에서는 읽기와 제안을 허용합니다. guarded에서는 실제 운영 조건을 모두 충족하면 자동 조치도 가능합니다. 00:00에는 시간 제한이 적용되어 새 자동 격리가 막힙니다. 06:00부터는 시간 제한이 풀립니다.",
          "시뮬레이션은 정책 규칙만 평가합니다. 정책을 활성화하거나 예산을 사용하거나 댓글을 변경하지 않습니다. 실제 자동 격리에는 해당 사이트와 언어에서 사전 승인된 규칙, 일치하는 근거, 가동 중인 복구 작업이 필요합니다. 호스트가 매번 현재 권한과 한도를 다시 확인합니다. 운영자가 수동 절차로 격리하기로 결정하면 요청자와 다른 승인 권한자가 계획을 검토하고 승인해야 합니다.",
        ],
        reference: {
          label: "신고된 댓글의 격리부터 복구까지 따라가기",
          href: `${pagePath("ko", "community")}#quarantine`,
        },
      },
      {
        id: "limits",
        title: "예산을 정하고 필요한 범위만 일시정지하기",
        steps: [
          "Budgets에서 배포 환경의 상한을 확인하고 사이트 한도를 정하세요. 각 에이전트 설정에서는 실행당 모델 호출 횟수나 UTC 기준 하루 토큰 수처럼 더 낮은 한도를 지정할 수 있습니다. 사용량이 미확인 상태라면 측정 상태를 먼저 확인한 뒤 남은 예산을 판단하세요.",
          "에이전트 하나를 멈추려면 해당 에이전트 설정을 여세요. 사이트 전체를 멈추려면 Budgets에서 Emergency pause site Runtime을 사용하세요. 새 작업 접수와 모델 제공자 호출이 중단되고, 이미 진행 중인 규칙 기반 작업은 안전하게 멈출 수 있는 지점까지 진행합니다. 다시 시작하려면 권한이 있는 관리자가 현재 준비 상태를 확인해야 합니다.",
        ],
      },
      {
        id: "delegate",
        title: "첫 편집 작업 맡기기",
        steps: [
          "저장한 에이전트에서 Review effective configuration을 여세요. 버전과 접근 범위, 예산을 검토하고 활성화할 때 수동 트리거를 등록하세요. 검토한 버전이 활성 상태인지 확인하세요.",
          "Run now를 누르고 이 가이드의 편집 요청을 Run goal에 붙여넣으세요. 요청을 한 번 제출한 뒤 View activity에서 실행 기록(Run)을 여세요.",
        ],
        check:
          "Publisher는 한 번 실행할 때 ChangeSet을 하나까지 준비할 수 있습니다. 수정할 글이 없으면 제안 없이 작업을 마칠 수 있습니다.",
      },
      {
        id: "review",
        title: "변경안을 읽고 반영 여부 결정하기",
        paragraphs: [
          "Run에 연결된 ChangeSet을 열거나 ChangeSets 목록에서 찾으세요. 제안된 검색 설명을 가이드 본문과 대조하세요. 독자가 이 글에서 무엇을 배울 수 있는지 정확하게 알려주나요?",
        ],
        steps: [
          "대상 문서와 변경 필드, 검증 결과, 미리보기를 확인하세요. 미리보기가 대기 중이거나 열리지 않으면 상태를 먼저 확인하세요.",
          "적용 작업에 대해 Request approval을 선택하세요. 검토 권한이 있다면 Approvals에서 적용할 계획을 확인하고, 재인증 요청이 있으면 인증한 뒤 승인하거나 반려하세요.",
          "승인 후에는 적용 권한이 있는 운영자가 ChangeSet으로 돌아가 Apply approved plan을 눌러 변경을 반영합니다. 그사이 문서나 계획이 바뀌었다면 새로고침해 현재 버전을 다시 검토하세요.",
        ],
      },
      {
        id: "verify",
        title: "사이트에 반영된 결과 확인하기",
        paragraphs: [
          "ChangeSet에서 View related runs를 선택하세요. Activity에서 실제 적용을 수행한 Action을 열어 검증 결과를 확인하세요. 다음 편집자가 제안부터 적용 결과까지 추적할 수 있도록 Run ID와 ChangeSet ID를 함께 기록해 두세요.",
          "결과가 불확실하면 요청을 다시 보내기 전에 기존 Action을 확인하세요. 다음 작업에서 Run now를 사용할 수 없다면 활성 버전에 수동 트리거가 등록되어 있는지, 해당 레시피가 호스트에 설치되어 있는지 확인하세요.",
        ],
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
