import { ArrowRight } from "lucide-react";
import { SiteBuildExplorer } from "./site-build-explorer";
import { ScrollScene } from "@/components/scroll-scene";
import { pagePath, type Locale } from "@/lib/locales";
import styles from "./site-creation-feature.module.css";

const guideSections = ["compare", "choose", "implement", "verify"] as const;

const copy = {
  en: {
    title: "What will you build with NexPress?",
    intro:
      "Choose a site and give your agent a brief. Compare three layouts, then follow your choice through implementation in NexPress and checks on the local site.",
    guide: "Site-building guide",
    guideIntro:
      "Follow one brief for a documentation site. Compare three designs on desktop and mobile, then take your choice through to working pages.",
    compare: "Compare three designs",
    choose: "Choose a direction",
    implement: "Build the pages",
    verify: "Verify the site",
    extend: "Add a workshop calendar",
  },
  ko: {
    title: "NexPress로 어떤 사이트를 만들까요?",
    intro:
      "만들 사이트를 고르고 에이전트에게 기획을 건네세요. 시안 세 가지를 비교한 뒤, 선택한 디자인을 NexPress로 구현하고 로컬 사이트에서 확인하는 과정을 따라가 보세요.",
    guide: "사이트 제작 가이드",
    guideIntro:
      "문서 사이트 기획 하나로 만든 시안 세 가지를 데스크톱과 모바일에서 비교하고, 선택한 안을 실제 페이지로 완성하는 과정을 따라가세요.",
    compare: "시안 3개 비교",
    choose: "시안 선택",
    implement: "페이지 구현",
    verify: "사이트 검증",
    extend: "워크숍 일정표로 확장",
  },
};

export function SiteCreationFeature({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const guide = pagePath(locale, "build");

  return (
    <section
      id="site-creation"
      className={`section ${styles.section}`}
      aria-labelledby="site-creation-title"
    >
      <div className="shell">
        <div className={styles.layout}>
          <header className={styles.intro}>
            <h2 id="site-creation-title">{t.title}</h2>
            <p className="section-intro">{t.intro}</p>
          </header>
          <SiteBuildExplorer locale={locale} />
        </div>
        <nav className={styles.guide} aria-labelledby="creation-guide-title">
          <div className={styles.art} aria-hidden="true">
            <ScrollScene kind="creation" />
          </div>
          <div className={styles.guideCopy}>
            <h3 id="creation-guide-title">
              <a href={guide}>
                {t.guide} <ArrowRight aria-hidden="true" />
              </a>
            </h3>
            <p>{t.guideIntro}</p>
          </div>
          <ol>
            {guideSections.map((id) => (
              <li key={id}>
                <a className="text-link" href={`${guide}#${id}`}>
                  {t[id]}
                </a>
              </li>
            ))}
            <li>
              <a className="text-link" href="#team-editing">
                {t.extend}
              </a>
            </li>
          </ol>
        </nav>
      </div>
    </section>
  );
}
