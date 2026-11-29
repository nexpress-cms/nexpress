"use client";

import { Clock, Eye, ShieldCheck, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { pagePath, type Locale } from "@/lib/locales";
import styles from "./policy-comparison.module.css";

const copy = {
  en: {
    label: "Agent Studio · Policies",
    title: "Decide how far Moderator can go.",
    intro:
      "A blocked link is spreading in your community. Should Moderator recommend a review, or could the site hide a matching comment? Compare two modes of the same policy before you activate it.",
    guide: "Compare a policy in Agent Studio",
    panel: "Sample quarantine policy",
    time: "Check a time (UTC)",
    quiet: "Quiet hours for new automatic quarantines",
    advise: "Recommend a review",
    adviseBody: "The agent can read and propose. Staff decide how to respond to the comment.",
    guardedQuiet: "Automatic quarantine is blocked",
    guardedQuietBody: "The quiet period has started. This policy blocks new automatic quarantines.",
    guardedOpen: "A matching comment can be quarantined",
    guardedOpenBody:
      "Quiet hours have ended. The host still checks the approved rule, evidence and limits for this comment.",
    scope:
      "In Agent Studio, a simulation evaluates policy rules without calling a model or changing a comment.",
    community: "See when a comment qualifies",
  },
  ko: {
    label: "Agent Studio · 정책",
    title: "Moderator에게 어디까지 맡길지 정하세요.",
    intro:
      "커뮤니티에 차단 링크가 퍼지고 있습니다. Moderator에게 검토 제안까지 맡길까요, 조건을 충족한 댓글의 자동 격리까지 허용할까요? 정책을 활성화하기 전에 같은 정책의 두 모드를 비교하세요.",
    guide: "Agent Studio에서 정책 비교하기",
    panel: "댓글 격리 정책 예시",
    time: "확인할 시각 (UTC)",
    quiet: "자동 격리를 시작할 수 없는 시간",
    advise: "검토 제안",
    adviseBody:
      "에이전트가 내용을 읽고 검토를 제안합니다. 댓글에 어떤 조치를 취할지는 운영자가 정합니다.",
    guardedQuiet: "자동 격리 제한",
    guardedQuietBody: "이 시간에는 차단 규칙에 맞는 댓글도 자동으로 격리할 수 없습니다.",
    guardedOpen: "조건 충족 시 자동 격리 가능",
    guardedOpenBody:
      "제한 시간이 끝났습니다. 호스트가 이 댓글의 근거와 실행 한도를 사전 승인된 규칙에 따라 확인합니다.",
    scope:
      "Agent Studio의 시뮬레이션은 정책 규칙만 평가합니다. 모델 호출이나 실제 댓글 변경은 일어나지 않습니다.",
    community: "자동 격리 조건 살펴보기",
  },
};

const probes = ["00:00", "06:00"] as const;

export function PolicyComparison({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [probe, setProbe] = useState<(typeof probes)[number]>("06:00");
  const isQuiet = probe === "00:00";

  return (
    <section
      id="policy-comparison"
      className={`section ${styles.section}`}
      aria-labelledby="policy-title"
    >
      <div className={`shell ${styles.layout}`}>
        <div>
          <p className="eyebrow">{t.label}</p>
          <h3 className="section-heading" id="policy-title">
            {t.title}
          </h3>
          <p className="section-intro">{t.intro}</p>
          <Link
            className={`text-link ${styles.guide}`}
            href={`${pagePath(locale, "studio")}#policy`}
          >
            {t.guide}
          </Link>
        </div>

        <article className={styles.card} aria-labelledby="policy-example-title">
          <header className={styles.header}>
            <SlidersHorizontal aria-hidden="true" />
            <h4 id="policy-example-title">{t.panel}</h4>
          </header>
          <div className={styles.controls}>
            <div className={styles.window}>
              <Clock aria-hidden="true" />
              <p>
                <small>{t.quiet}</small>
                <strong>00:00–06:00 UTC</strong>
              </p>
            </div>
            <fieldset className={styles.picker}>
              <legend>{t.time}</legend>
              <div>
                {probes.map((time) => (
                  <label key={time}>
                    <input
                      type="radio"
                      name="policy-example-time"
                      value={time}
                      checked={probe === time}
                      onChange={() => setProbe(time)}
                    />
                    <span>{time}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className={styles.comparison}>
            <div className={styles.mode}>
              <span className={styles.modeName}>
                <Eye aria-hidden="true" />
                advise
              </span>
              <h5>{t.advise}</h5>
              <p>{t.adviseBody}</p>
            </div>
            <div className={styles.mode}>
              <span className={styles.modeName}>
                <ShieldCheck aria-hidden="true" />
                guarded
              </span>
              <div aria-live="polite" aria-atomic="true">
                <h5>{isQuiet ? t.guardedQuiet : t.guardedOpen}</h5>
                <p>{isQuiet ? t.guardedQuietBody : t.guardedOpenBody}</p>
              </div>
            </div>
          </div>
          <footer className={styles.footer}>
            <p>{t.scope}</p>
            <Link className="text-link" href={`${pagePath(locale, "community")}#quarantine`}>
              {t.community}
            </Link>
          </footer>
        </article>
      </div>
    </section>
  );
}
