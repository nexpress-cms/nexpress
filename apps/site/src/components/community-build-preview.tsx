import type { Locale } from "@/lib/locales";
import styles from "./community-build-preview.module.css";

const copy = {
  en: {
    club: "Repair Club",
    notices: "Club notices",
    pinned: "Pinned notice",
    workshop: "Saturday repair meetup",
    questions: "Repair questions",
    ask: "Ask a question",
    chair: "Which glue for a chair?",
    lamp: "Can I mend a lampshade?",
    staff: "Staff posts",
    members: "Member posts",
  },
  ko: {
    club: "수리 모임",
    notices: "모임 공지",
    pinned: "상단 공지",
    workshop: "토요일 수리 모임",
    questions: "수리 질문",
    ask: "질문 쓰기",
    chair: "의자 다리엔 어떤 접착제?",
    lamp: "전등갓도 고칠 수 있나요?",
    staff: "운영진 작성",
    members: "회원 작성",
  },
};

export function CommunityBuildPreview({ locale, design }: { locale: Locale; design: string }) {
  const t = copy[locale];
  return (
    <span className={styles.preview} data-design={design} aria-hidden="true">
      <span className={styles.sheet}>
        <span className={styles.name}>{t.club}</span>
        {design === "bulletin" ? (
          <>
            <span className={styles.poster}>
              <span className={styles.meta}>{t.pinned}</span>
              <span className={styles.headline}>{t.workshop}</span>
            </span>
            <span className={styles.line}>
              {t.questions} <span>↗</span>
            </span>
          </>
        ) : design === "questions" ? (
          <>
            <span className={styles.questionHead}>
              <span>{t.questions}</span>
              <span className={styles.ask}>{t.ask}</span>
            </span>
            <span className={styles.question}>{t.chair}</span>
            <span className={styles.question}>{t.lamp}</span>
            <span className={styles.noticeLink}>{t.notices} ↗</span>
          </>
        ) : (
          <span className={styles.boards}>
            <span className={styles.tile}>
              <span className={styles.tileIcon}>↗</span>
              <span>{t.notices}</span>
              <span className={styles.meta}>{t.staff}</span>
            </span>
            <span className={styles.tile}>
              <span className={styles.tileIcon}>?</span>
              <span>{t.questions}</span>
              <span className={styles.meta}>{t.members}</span>
            </span>
          </span>
        )}
      </span>
    </span>
  );
}
