import type { Locale } from "@/lib/locales";
import type { GuideArticle } from "./article";

export const guardian = {
  en: {
    title: "Respond to repeated sign-in failures with Guardian",
    description:
      "Guardian groups repeated staff sign-in failures from the same network into one incident. After staff escalate it, a qualified deployment policy can temporarily limit matching requests and let that limit expire automatically.",
    prerequisite:
      "The host must connect Guardian to password sign-in outcomes and give reviewers access to the site's incidents. Request limits also need a response service and an enforcement adapter on the live request path. Session revocation needs the successful sign-in observer and its own response service.",
    prompt:
      "Use the NexPress test fixtures to walk me through a staff sign-in incident on a shared network. Show which evidence opens the incident, who decides whether to limit requests, and how we can confirm expiry. Identify the extra evidence and approval needed to revoke one browser session. Check which of these services our host has installed.",
    decisionPaths: [
      {
        title: "Staff escalation, then a policy check",
        body: "Guardian records repeated failures automatically. After staff raise the incident to High or Critical, a qualified policy can authorize a short limit on the affected authentication requests.",
        link: "Check the automatic limit conditions",
        sectionId: "automatic",
      },
      {
        title: "Approval for a specific action",
        body: "A manual limit needs approval from a different authorized staff member. Revoking one verified browser session needs approval from a super administrator other than the requester.",
        link: "Follow the staff approval steps",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "observe",
        title: "Open the sign-in incident",
        paragraphs: [
          "Five distinct password sign-in rejections within one fixed ten-minute UTC window trigger a Medium signal when the site, network and audience match. Guardian automatically opens an incident or adds the signal to the existing open incident. Staff and member sign-ins count separately. This rule works without a model.",
          "In Agent Studio, open Incidents and filter by `guardian.login-failures`. Check the site, audience and observation window. The count means at least five observed failures. At a shared office, they could belong to several people using different accounts.",
        ],
        check:
          "The signal records the failures. Existing account lockout and rate-limit policies continue to apply. You can leave the incident under observation while you investigate.",
      },
      {
        id: "automatic",
        title: "Apply a limit under a qualified policy",
        paragraphs: [
          "For the deployment to qualify, the team needs independent security review and approval, evidence from observing production traffic without applying limits, a review of the impact on shared networks, and a verified way to lift a limit. Automatic response stays disabled until the host can verify this evidence.",
        ],
        steps: [
          "A staff member reviews the incident and raises its severity to High or Critical if the evidence warrants it. The original signal keeps its Medium rating.",
          "When the host requests a limit, Guardian verifies the signed observations, their age and the staff decision. The current policy, permissions, enforcement coverage and budget must all allow the action.",
          "When those checks pass, the host can apply a 1–15 minute limit without another approval for that action. In this example it covers `auth.staff` requests from the observed network on this site. Member authentication stays outside its scope.",
        ],
      },
      {
        id: "approve",
        title: "Request an individually approved limit",
        steps: [
          "In the incident's Guardian temporary request limits panel, an authorized staff member selects the permitted scope and enters a duration in seconds. The allowed range is 1–60 minutes, up to the host policy's maximum. Choose Prepare temporary request limit.",
          "A different authorized staff member reviews the target, scope and duration, reauthenticates and approves the plan. The requester then executes the approved response. Guardian rechecks the incident and policy and verifies that the limit took effect.",
        ],
        check:
          "To lift a limit early, prepare a separate removal plan for that limit. A different staff member must approve it before execution.",
      },
      {
        id: "verify",
        title: "Check enforcement and expiry",
        paragraphs: [
          "Check the recorded restriction, scope and expiry. In a test deployment, confirm that matching staff authentication requests are limited and member authentication is unaffected by this action. If a manual response has an uncertain outcome, Check result verifies the existing action.",
          "This restriction stops denying requests at its original expiry, even if the cleanup worker is delayed. Replaying the automatic action keeps that deadline. Check the cleanup record separately to see when the host confirmed removal.",
        ],
      },
      {
        id: "session",
        title: "Revoke one verified browser session",
        paragraphs: [
          "A successful sign-in can open a separate investigation. Guardian can identify the newly created browser session when the preceding ten minutes contain five failures matching that success on site, network, audience and login identifier.",
        ],
        steps: [
          "In Guardian session revocation, check the exact session family, its creation time and the affected site count. Prepare a plan for that family. Revocation can affect access across the deployment.",
          "A super administrator other than the requester reviews the impact and approves with recent reauthentication in the same staff session. The requester then selects Execute approved session revocation.",
        ],
        check:
          "The session's access and refresh tokens, including rotated tokens, are invalid. Other browser sessions stay valid. Signing in again creates a new session family.",
      },
    ],
  },
  ko: {
    title: "Guardian으로 반복 로그인 실패에 대응하기",
    description:
      "같은 네트워크에서 직원 로그인이 반복해서 실패하면 Guardian이 관련 기록을 한 사건으로 묶습니다. 담당자가 심각도를 높이고 배포 정책의 조건이 충족되면 해당 인증 요청에 한시 제한을 적용할 수 있고, 만료 시각이 되면 제한 효력이 끝납니다.",
    prerequisite:
      "호스트에 비밀번호 로그인 결과를 관찰하는 Guardian 서비스를 연결하고 담당자에게 해당 사이트의 사건 조회 권한을 부여하세요. 한시 제한에는 대응 서비스와 실제 요청 경로에 연결된 제한 어댑터가 필요합니다. 세션 종료에는 로그인 성공을 관찰하는 기능과 별도의 세션 종료 서비스가 필요합니다.",
    prompt:
      "NexPress 테스트 사례를 사용해 사무실 공유망에서 직원 로그인이 반복해서 실패한 사건을 보여줘. 사건을 여는 근거와 요청 제한을 결정하는 사람, 제한 만료를 확인하는 방법을 알려줘. 특정 브라우저 세션을 종료하려면 어떤 근거와 승인이 더 필요한지 설명하고, 우리 호스트에 연결된 기능을 확인해 줘.",
    decisionPaths: [
      {
        title: "직원이 심각도를 높이면 정책 확인",
        body: "Guardian이 반복 실패를 자동으로 기록합니다. 직원이 사건의 심각도를 높음 또는 긴급으로 올리면, 검증된 정책에 따라 해당 인증 요청을 잠시 제한할 수 있습니다.",
        link: "자동 제한 조건 보기",
        sectionId: "automatic",
      },
      {
        title: "조치마다 권한자가 개별 승인",
        body: "수동 제한은 요청자와 다른 권한자가 승인합니다. 확인된 브라우저 세션 하나를 종료하려면 요청자와 다른 최고 관리자의 승인이 필요합니다.",
        link: "건별 승인 절차 보기",
        sectionId: "approve",
      },
    ],
    sections: [
      {
        id: "observe",
        title: "로그인 실패 사건 열기",
        paragraphs: [
          "같은 사이트·네트워크에서 같은 유형의 비밀번호 로그인이 UTC 기준으로 나눈 10분 구간 안에 다섯 번 거절되면 중간(Medium) 심각도의 신호가 생깁니다. Guardian은 자동으로 사건을 열거나 이미 열린 사건에 이 신호를 추가합니다. 직원과 회원 로그인은 따로 집계하며 모델 호출이 필요하지 않습니다.",
          "Agent Studio의 Incidents에서 `guardian.login-failures`로 필터링하고 사이트, 직원·회원 구분, 관찰 시간대를 확인하세요. 기록은 관찰한 실패가 최소 다섯 건이라는 뜻입니다. 사무실 공유망이라면 서로 다른 계정을 쓰는 여러 직원의 시도가 함께 잡힐 수 있습니다.",
        ],
        check:
          "신호는 실패 내역을 기록합니다. 기존 계정 잠금과 요청 제한 정책은 계속 적용됩니다. 원인을 더 살펴봐야 한다면 추가 조치 없이 관찰을 이어가세요.",
      },
      {
        id: "automatic",
        title: "검증된 정책으로 요청을 잠시 제한하기",
        paragraphs: [
          "이 경로를 사용하려면 배포에 대한 독립적인 보안 검토와 승인, 제한을 적용하지 않고 실제 트래픽을 관찰한 결과, 공유망 정상 사용자에 미치는 영향 평가, 제한 해제 검증이 필요합니다. 호스트가 이 근거를 확인할 수 있어야 자동 제한이 활성화됩니다.",
        ],
        steps: [
          "담당 직원이 사건을 검토하고 근거가 충분하면 사건의 심각도를 높음(High) 또는 긴급(Critical)으로 올립니다. 원래 신호에는 중간 심각도가 그대로 남습니다.",
          "호스트가 제한을 요청하면 Guardian이 서명된 관찰 기록과 관찰 시각, 직원의 심각도 상향 기록을 확인합니다. 현재 정책과 권한, 실제 요청에 제한을 적용할 수 있는 범위, 실행 한도도 충족해야 합니다.",
          "조건이 맞으면 호스트는 건별 추가 승인 없이 1~15분 동안 제한을 적용할 수 있습니다. 이 예시의 대상은 이 사이트에서 관찰된 네트워크를 통한 직원 인증 요청(`auth.staff`)입니다. 회원 인증은 이 조치의 범위 밖입니다.",
        ],
      },
      {
        id: "approve",
        title: "건별 승인을 받아 요청 제한하기",
        steps: [
          "권한 있는 직원이 사건의 Guardian temporary request limits에서 허용된 범위를 선택하고 기간을 초 단위로 입력합니다. 1~60분 사이에서 호스트 정책의 상한까지 지정할 수 있습니다. Prepare temporary request limit을 선택하세요.",
          "요청자와 다른 권한자가 대상·범위·기간을 검토하고 재인증해 승인합니다. 요청자가 승인된 계획을 실행하면 Guardian이 사건과 정책을 다시 확인하고 제한이 실제로 적용됐는지 검증합니다.",
        ],
        check:
          "만료 전에 해제하려면 해당 제한의 해제 계획을 별도로 준비하세요. 이 계획도 요청자와 다른 직원이 승인한 뒤 실행합니다.",
      },
      {
        id: "verify",
        title: "제한의 적용 범위와 만료 확인하기",
        paragraphs: [
          "기록된 제한의 범위와 만료 시각을 확인하세요. 테스트 환경에서 해당 네트워크의 직원 인증 요청에는 제한이 적용되고 회원 인증은 이 조치의 영향을 받지 않는지 확인합니다. 건별 승인으로 실행한 결과가 불확실하면 Check result에서 기존 조치의 결과를 다시 확인하세요.",
          "정리 작업이 늦어져도 처음 정한 만료 시각에 이 제한의 효력은 끝납니다. 자동 조치를 다시 요청해도 만료 시각은 그대로입니다. 호스트가 제한 해제를 확인한 시점은 정리 기록에서 따로 볼 수 있습니다.",
        ],
      },
      {
        id: "session",
        title: "확인된 브라우저 세션 하나 종료하기",
        paragraphs: [
          "실제로 로그인에 성공했다면 별도로 세션을 조사할 수 있습니다. 성공 직전 10분 동안 같은 사이트·네트워크·유형·로그인 식별자에 해당하는 실패가 다섯 건 확인되면 Guardian이 그때 생성된 브라우저 세션을 특정합니다.",
        ],
        steps: [
          "Guardian session revocation에서 대상 세션, 생성 시각, 영향을 받는 사이트 수를 확인하고 해당 세션의 종료 계획을 준비하세요. 이 브라우저 세션으로 이용하던 다른 사이트에서도 접근이 끊길 수 있습니다.",
          "요청자와 다른 최고 관리자가 영향 범위를 검토하고 같은 직원 세션에서 최근에 재인증했는지 확인한 뒤 승인합니다. 요청자가 Execute approved session revocation을 선택해 실행합니다.",
        ],
        check:
          "그 세션에서 발급되거나 갱신된 액세스 토큰과 리프레시 토큰이 무효화됩니다. 다른 브라우저 세션은 유효하며, 다시 로그인하면 새 세션이 생깁니다.",
      },
    ],
  },
} satisfies Record<Locale, GuideArticle>;
