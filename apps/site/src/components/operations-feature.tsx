import { ArrowRight, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { pagePath, type Locale } from "@/lib/locales";
import styles from "./operations-feature.module.css";

const agents = [
  { id: "operator", name: "Operator", icon: RotateCcw },
  { id: "guardian", name: "Guardian", icon: ShieldCheck },
] as const;

const copy = {
  en: {
    title: "When a review stalls or staff sign-ins keep failing",
    operator: {
      title: "Prepare a retry for a failed guide review.",
      responses: [
        [
          "When jobs pile up",
          "If enough jobs have waited too long, a configured queue trigger can start a read-only Operator check. Operator inspects the backlog and suggests recovery steps when there is work for staff to do.",
        ],
        [
          "When a review has already failed",
          "Publisher stopped before drafting an edit. Give Operator that run’s ID. It checks whether the run can be retried and prepares a plan for an authorized staff member to approve.",
        ],
      ],
      detailLabel: "When does a retry need approval?",
      detail:
        "During an open run, Runtime can retry a temporary model-call failure within its call limit and budget. Once the run has failed, the reviewer reauthenticates to approve its retry plan. The executor rechecks the plan and queues a linked run that staff can follow in Activity.",
      link: "Follow a failed review through recovery",
    },
    guardian: {
      title: "Bring related sign-in failures to staff as one incident.",
      responses: [
        [
          "A pattern emerges in staff sign-ins",
          "With sign-in observation connected, Guardian groups repeated failures from one network on the site into an incident. Staff can open it in Agent Studio to see the affected site and the observation period.",
        ],
        [
          "Staff assess the incident",
          "If staff raise its severity to High or Critical, the host can invoke a verified policy to temporarily limit staff sign-ins from that network without a second approval. The limit expires automatically.",
        ],
      ],
      detailLabel: "Who approves a manual response?",
      detail:
        "A different authorized staff member must approve a manual limit before the requester executes it. Ending a verified browser session requires approval from a super administrator other than the requester.",
      link: "Follow a sign-in incident through response",
    },
  },
  ko: {
    title: "콘텐츠 검토가 멈추거나 직원 로그인이 반복해서 실패하면",
    operator: {
      title: "멈춘 가이드 검토의 재시도를 제안합니다.",
      responses: [
        [
          "작업이 대기열에 쌓이면",
          "대기 작업 수와 대기 시간이 모두 기준에 이르면, 사이트에 연결한 트리거가 Operator의 읽기 전용 진단을 시작할 수 있습니다. Operator는 대기열을 살펴보고 조치가 필요하면 운영자에게 복구 절차를 제안합니다.",
        ],
        [
          "가이드 검토가 이미 실패했다면",
          "Publisher가 수정안을 작성하기 전에 멈췄습니다. 실패한 실행의 ID를 주면 Operator가 재시도 가능 여부를 확인하고, 권한 있는 운영자에게 재시도 계획의 승인을 요청합니다.",
        ],
      ],
      detailLabel: "어떤 재시도에 승인이 필요한가요?",
      detail:
        "실행 중 모델 호출이 일시적으로 실패하면 Runtime이 호출 한도와 예산 안에서 다시 시도할 수 있습니다. 실행이 실패로 끝났다면 운영자가 재인증해 재시도 계획을 승인합니다. 실행기가 조건을 다시 확인하고 새 실행을 대기열에 넣으면 Activity에서 원래 실행과 연결된 결과를 살펴볼 수 있습니다.",
      link: "검토 실패부터 복구까지 따라가기",
    },
    guardian: {
      title: "반복되는 직원 로그인 실패를 한 사건으로 모읍니다.",
      responses: [
        [
          "같은 네트워크에서 로그인이 계속 실패하면",
          "로그인 관찰 기능을 연결하면 Guardian은 해당 사이트에서 반복되는 실패를 한 사건에 기록합니다. 운영자는 Agent Studio에서 대상 사이트와 실패가 반복된 시간대를 확인합니다.",
        ],
        [
          "운영자가 사건의 심각도를 검토하면",
          "운영자가 심각도를 높음 또는 긴급으로 올린 뒤 호스트가 검증된 정책을 실행하면, 건별 추가 승인 없이 해당 네트워크의 직원 로그인을 잠시 제한할 수 있습니다. 정해진 시간이 지나면 제한은 자동으로 풀립니다.",
        ],
      ],
      detailLabel: "직접 조치할 때는 누가 승인하나요?",
      detail:
        "수동 제한은 요청자와 다른 권한자가 승인한 뒤 요청자가 실행합니다. 확인된 브라우저 세션 하나를 종료하려면 요청자와 다른 최고 관리자가 승인해야 합니다.",
      link: "로그인 실패 감지부터 대응까지 따라가기",
    },
  },
};

export function OperationsFeature({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <section
      id="agent-operations"
      className={`section ${styles.section}`}
      aria-labelledby="agent-operations-title"
    >
      <div className="shell">
        <h3 className="section-heading" id="agent-operations-title">
          {t.title}
        </h3>
        <div className={styles.grid}>
          {agents.map(({ id, name, icon: Icon }) => {
            const item = t[id];
            return (
              <article key={id} className={styles.card} aria-labelledby={`${id}-case-title`}>
                <header>
                  <p className={styles.agent}>
                    <Icon aria-hidden="true" />
                    {name}
                  </p>
                  <h4 id={`${id}-case-title`}>{item.title}</h4>
                </header>
                <dl className={styles.responses}>
                  {item.responses.map(([label, body]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{body}</dd>
                    </div>
                  ))}
                </dl>
                <details className={styles.detail}>
                  <summary>{item.detailLabel}</summary>
                  <p>{item.detail}</p>
                </details>
                <Link className={`text-link ${styles.link}`} href={pagePath(locale, id)}>
                  {item.link} <ArrowRight aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
