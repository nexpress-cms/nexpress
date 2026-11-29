"use client";

import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Images,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { blogBuildCase } from "@/lib/blog-build-case";
import { portfolioBuildCase } from "@/lib/portfolio-build-case";
import { communityBuildCase } from "@/lib/community-build-case";
import { pagePath, type Locale } from "@/lib/locales";
import type { BuildCase } from "@/lib/site-build-case";
import { BlogDesignPreview } from "./blog-design-preview";
import { PortfolioBuildPreview } from "./portfolio-build-preview";
import { CommunityBuildPreview } from "./community-build-preview";
import { SiteBuildStory } from "./site-build-story";
import styles from "./site-creation-feature.module.css";

// Keep each set of design IDs paired with the preview that knows how to draw it.
function siteCase<Id extends string>(
  stories: Record<Locale, BuildCase<Id>>,
  icon: LucideIcon,
  preview: ComponentType<{ locale: Locale; design: Id }>,
) {
  return {
    stories,
    icon,
    player: (locale: Locale) => (
      <SiteBuildStory locale={locale} story={stories[locale]} icon={icon} preview={preview} />
    ),
  };
}

const cases = {
  blog: siteCase(blogBuildCase, BookOpen, BlogDesignPreview),
  portfolio: siteCase(portfolioBuildCase, Images, PortfolioBuildPreview),
  community: siteCase(communityBuildCase, MessagesSquare, CommunityBuildPreview),
};
const caseIds = ["blog", "portfolio", "community"] as const;
type CaseId = (typeof caseIds)[number];

const copy = {
  en: {
    choose: "Choose a site to build",
    blog: ["Blog", "Publish field recordings and let readers follow a tag to the next story."],
    portfolio: [
      "Portfolio",
      "Present two studio projects with the images, roles and credits behind them.",
    ],
    community: ["Community", "Share public notices and give members a place to ask questions."],
    brief: "Brief",
    build: "Build",
    verify: "Verify",
    wordpress: "Already have a WordPress blog? Preview your import",
  },
  ko: {
    choose: "만들 사이트 고르기",
    blog: ["블로그", "소리 채집 기록을 발행하고, 태그로 다음 글을 이어 읽게 합니다."],
    portfolio: [
      "포트폴리오",
      "스튜디오 작업 두 편을 이미지와 함께 소개하고 프로젝트별 역할과 참여자를 보여줍니다.",
    ],
    community: ["커뮤니티", "누구나 공지를 읽고, 회원은 질문을 올릴 수 있는 게시판을 만듭니다."],
    brief: "기획",
    build: "구현",
    verify: "검증",
    wordpress: "기존 WordPress 블로그의 이전 결과 미리 보기",
  },
};

export function SiteBuildExplorer({ locale }: { locale: Locale }) {
  const [active, setActive] = useState<CaseId>("blog");
  const t = copy[locale];

  return (
    <>
      <fieldset className={styles.examples}>
        <legend>{t.choose}</legend>
        <div className={styles.caseOptions}>
          {caseIds.map((id) => {
            const Icon = cases[id].icon;
            return (
              <label key={id}>
                <input
                  type="radio"
                  name="site-build-case"
                  className="sr-only"
                  value={id}
                  checked={active === id}
                  onChange={() => setActive(id)}
                  aria-labelledby={`case-name-${id}`}
                  aria-controls="build-walkthrough"
                />
                <span className={styles.caseCard}>
                  <Icon aria-hidden="true" />
                  <span>
                    <strong id={`case-name-${id}`}>{t[id][0]}</strong>
                    <span className={styles.caseSummary}>{t[id][1]}</span>
                  </span>
                  <ChevronRight className={styles.caseArrow} aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className={styles.story} id="blog-build">
        <div id="build-walkthrough" className={styles.player} key={active}>
          {cases[active].player(locale)}
        </div>
        {active === "blog" && (
          <a
            className={`text-link ${styles.importLink}`}
            href={`${pagePath(locale, "build")}#wordpress`}
          >
            {t.wordpress} <ArrowRight aria-hidden="true" />
          </a>
        )}
        <noscript>
          <div className={styles.readCases}>
            {caseIds.map((id) => {
              const item = cases[id].stories[locale];
              return (
                <details key={id}>
                  <summary>{item.title}</summary>
                  <p>
                    <strong>{t.brief}</strong> {item.message}
                  </p>
                  {item.directions.map((direction) => (
                    <details key={direction.id}>
                      <summary>
                        {direction.name} · {direction.reason}
                      </summary>
                      <p>
                        <strong>{t.build}</strong> {direction.build}
                      </p>
                      <p>
                        <strong>{t.verify}</strong> {direction.check}
                      </p>
                    </details>
                  ))}
                  {item.checks.map((check) => (
                    <p key={check.surface}>
                      <strong>{check.surface}</strong> {check.action}
                    </p>
                  ))}
                </details>
              );
            })}
          </div>
        </noscript>
      </div>
    </>
  );
}
