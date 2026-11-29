import { BookOpen, ListChecks, Terminal, Wrench } from "lucide-react";
import type { Locale } from "@/lib/locales";
import styles from "./build-directions.module.css";

const copy = {
  en: {
    guide: "First installation",
    checklist: ["Check prerequisites", "Install the product", "Troubleshoot setup"],
    index: "Browse by task",
    tasks: ["Prepare", "Install", "Check result", "Fix an issue"],
    help: "Where are you stuck?",
    symptom: "Install failed",
    checks: ["Missing dependency", "Connection error"],
    captions: [
      {
        title: "Guided start",
        body: "A checklist leads into installation and then troubleshooting. Choose this for first-time installers who need a clear order. Returning readers have further to scroll.",
      },
      {
        title: "Task index",
        body: "A compact grid sends returning readers straight to a task. New readers must decide for themselves which task comes first.",
      },
      {
        title: "Troubleshooting desk",
        body: "Readers start with a symptom and follow a diagnostic branch. This shortens the path to a fix, but leaves first-time installers without a sequence.",
      },
    ],
  },
  ko: {
    guide: "처음 설치하기",
    checklist: ["준비물 확인", "제품 설치", "설치 문제 해결"],
    index: "작업별 문서",
    tasks: ["준비", "설치", "결과 확인", "문제 해결"],
    help: "어디에서 막혔나요?",
    symptom: "설치 실패",
    checks: ["필수 도구 누락", "연결 오류"],
    captions: [
      {
        title: "단계별 시작",
        body: "준비물을 확인한 뒤 설치와 문제 해결로 이어집니다. 순서가 필요한 첫 설치자에게 알맞습니다. 재방문자가 특정 항목을 찾으려면 더 내려가야 합니다.",
      },
      {
        title: "작업별 색인",
        body: "재방문자는 작업 목록에서 필요한 문서로 바로 갑니다. 처음 온 독자는 어떤 작업부터 해야 할지 직접 판단해야 합니다.",
      },
      {
        title: "문제 해결 데스크",
        body: "독자가 겪는 증상에서 출발해 원인별로 진단합니다. 해결책은 빨리 찾을 수 있지만 첫 설치자가 따라갈 순서는 드러나지 않습니다.",
      },
    ],
  },
};

const taskIcons = [ListChecks, Terminal, BookOpen, Wrench];

export function BuildDirections({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const examples = [
    <div className={styles.guided} key="guided">
      <strong>{t.guide}</strong>
      <ol>
        {t.checklist.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </div>,
    <div className={styles.index} key="index">
      <strong>{t.index}</strong>
      <ul>
        {t.tasks.map((task, index) => {
          const Icon = taskIcons[index];
          return (
            <li key={task}>
              <Icon aria-hidden="true" />
              {task}
            </li>
          );
        })}
      </ul>
    </div>,
    <div className={styles.desk} key="desk">
      <strong>{t.help}</strong>
      <span className={styles.symptom}>{t.symptom}</span>
      <ul>
        {t.checks.map((check) => (
          <li key={check}>{check}</li>
        ))}
      </ul>
    </div>,
  ];

  return (
    <div className={styles.comparison}>
      {t.captions.map(({ title, body }, index) => (
        <figure className={styles.card} key={title}>
          <div className={styles.preview} aria-hidden="true">
            {examples[index]}
          </div>
          <figcaption>
            <h3>
              <span>{["A", "B", "C"][index]}</span> {title}
            </h3>
            <p>{body}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
