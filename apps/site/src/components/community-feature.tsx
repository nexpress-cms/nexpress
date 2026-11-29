import { ChevronDown, MessagesSquare, ShieldCheck, UserCheck } from "lucide-react";
import Link from "next/link";
import { ScrollScene } from "@/components/scroll-scene";
import { pagePath, type Locale } from "@/lib/locales";
import styles from "./community-feature.module.css";

const responses = [
  { id: "automatic", icon: ShieldCheck },
  { id: "staff", icon: UserCheck },
] as const;

const community = {
  en: {
    eyebrow: "Community automation",
    title: "Moderator looks beyond a single spam report.",
    intro:
      "A reader reports a link on the questions board. On a schedule or a matching event, Moderator reviews the related comments and reports. Your team can see its assessment alongside the evidence in Agent Studio.",
    guide: "Follow the report through review and recovery",
    example: "Questions board · Example Moderator assessment",
    finding: "Several authors have posted the same blocked link.",
    assessment:
      "Moderator flags the pattern as likely spam. Public replies stay public and pending replies stay in the review queue.",
    automatic: {
      title: "When the pattern meets the quarantine policy",
      condition:
        "The host checks the domain and the number of distinct comments and authors against a policy tested and approved for this site and language. If permissions and limits also allow it, the host temporarily hides the matching comment.",
      summary: "At expiry, check whether the comment can be restored",
      detail:
        "The recovery job checks the comment’s version and the host’s permission to restore it. A previously public comment can become visible again. A pending one returns to the review queue. A changed comment stays quarantined for staff.",
    },
    staff: {
      title: "When several reports point to just one reply",
      condition:
        "Repeat reports count as one target. Staff can close the review or request quarantine for an eligible comment. A second authorized reviewer approves the plan before the requester executes it.",
      summary: "Restore a comment through staff review",
      detail:
        "The requester prepares a separate restore plan. A different reviewer approves it, then the requester restores the comment and checks its visibility.",
    },
  },
  ko: {
    eyebrow: "커뮤니티 운영 자동화",
    title: "신고가 들어오면 Moderator가 관련 댓글도 살핍니다.",
    intro:
      "독자가 질문 게시판에 올라온 링크를 신고했습니다. 예약한 시간이 되거나 설정한 이벤트가 발생하면 Moderator가 관련 댓글과 신고를 함께 검토합니다. 운영팀은 Agent Studio에서 평가와 그 근거를 확인합니다.",
    guide: "신고 검토부터 댓글 복구까지 보기",
    example: "질문 게시판 · Moderator 평가 예시",
    finding: "서로 다른 작성자가 같은 차단 링크를 올렸습니다.",
    assessment:
      "Moderator는 반복되는 링크를 근거로 스팸 가능성이 있다고 판단합니다. 공개 댓글은 계속 보이고, 검토 대기 댓글은 대기열에 남습니다.",
    automatic: {
      title: "반복 게시가 자동 격리 조건을 충족할 때",
      condition:
        "호스트는 해당 사이트와 언어에서 검증하고 사전 승인한 정책에 따라 도메인과 서로 다른 댓글 수, 작성자 수를 다시 확인합니다. 권한과 실행 한도까지 충족하면 해당 댓글을 임시로 숨깁니다.",
      summary: "격리 기간이 끝나면 어디까지 복구할까요?",
      detail:
        "복구 작업이 댓글 버전과 복구 권한을 확인합니다. 공개됐던 댓글은 다시 공개하고, 검토 대기였던 댓글은 대기열로 돌려보냅니다. 그사이 내용이 바뀐 댓글은 격리 상태에서 운영자가 확인합니다.",
    },
    staff: {
      title: "여러 신고가 댓글 하나를 가리킬 때",
      condition:
        "같은 댓글에 신고가 몰려도 대상은 한 건입니다. 운영자는 근거를 보고 검토를 마치거나 격리 가능한 댓글에 대해 조치를 요청합니다. 승인 권한이 있는 다른 운영자가 계획을 승인하면 요청자가 실행합니다.",
      summary: "운영자 승인으로 댓글을 복구하려면?",
      detail:
        "요청자가 별도의 복구 계획을 올립니다. 다른 운영자가 승인하면 요청자가 댓글을 복구하고 독자에게 어떻게 보이는지 확인합니다.",
    },
  },
};

export function CommunityFeature({ locale }: { locale: Locale }) {
  const t = community[locale];
  return (
    <section
      id="community-operations"
      className={`section ${styles.section}`}
      aria-labelledby="community-title"
    >
      <div className={`shell ${styles.layout}`}>
        <div className={styles.intro}>
          <p className="eyebrow">{t.eyebrow}</p>
          <h3 className="section-heading" id="community-title">
            {t.title}
          </h3>
          <p className="section-intro">{t.intro}</p>
          <Link className="text-link" href={pagePath(locale, "community")}>
            {t.guide}
          </Link>
          <div className={styles.art}>
            <ScrollScene kind="community" />
          </div>
        </div>
        <article className={styles.incident} aria-labelledby="community-example-title">
          <header className={styles.thread}>
            <MessagesSquare aria-hidden="true" />
            <div>
              <p>{t.example}</p>
              <h4 id="community-example-title">{t.finding}</h4>
              <p className={styles.assessment}>{t.assessment}</p>
            </div>
          </header>
          {responses.map(({ id, icon: Icon }) => (
            <section className={styles.response} key={id} aria-labelledby={`community-${id}`}>
              <h5 id={`community-${id}`}>
                <Icon aria-hidden="true" />
                {t[id].title}
              </h5>
              <p>{t[id].condition}</p>
              <details>
                <summary>
                  {t[id].summary}
                  <ChevronDown aria-hidden="true" />
                </summary>
                <p>{t[id].detail}</p>
              </details>
            </section>
          ))}
        </article>
      </div>
    </section>
  );
}
