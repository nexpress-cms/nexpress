"use client";

import {
  ArrowDownRight,
  ArrowRight,
  Check,
  CodeXml,
  LayoutTemplate,
  MessageSquareText,
  MonitorCheck,
  MousePointer2,
  type LucideIcon,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { pagePath, type Locale } from "@/lib/locales";
import type { BuildCase, BuildDirection } from "@/lib/site-build-case";
import { StoryMessage, StoryPanel } from "./story-panel";
import { StoryPlayback } from "./story-playback";
import styles from "./site-build-story.module.css";

const copy = {
  en: {
    play: "Play walkthrough",
    pause: "Pause walkthrough",
    tabs: ["Brief", "Designs", "Choice", "Build", "Verify"],
    setup: "Create the project",
    sent: "Brief sent to Codex",
    selected: "Your choice",
    next: "Give the agent your design choice",
    implementation: "Connect the layout to NexPress",
    verify: "Check the local build before launch",
    guide: "Follow the site-building guide",
    layout: "Selected layout",
    compose: "Brief your coding agent",
    replay: "Start this walkthrough again",
  },
  ko: {
    play: "재생",
    pause: "일시정지",
    tabs: ["기획", "시안 비교", "선택", "구현", "검증"],
    setup: "프로젝트 생성",
    sent: "Codex에 기획 전달됨",
    selected: "선택한 시안",
    next: "고른 시안으로 구현을 요청하세요",
    implementation: "고른 디자인에 NexPress 콘텐츠 연결하기",
    verify: "공개 전, 로컬 사이트에서 확인하기",
    guide: "사이트 제작 가이드 따라가기",
    layout: "선택한 시안",
    compose: "에이전트에게 기획 전달하기",
    replay: "이 사례 다시 보기",
  },
};

export function SiteBuildStory<Id extends string>({
  locale,
  story,
  icon: Icon,
  preview: Preview,
}: {
  locale: Locale;
  story: BuildCase<Id>;
  icon: LucideIcon;
  preview: ComponentType<{ locale: Locale; design: Id }>;
}) {
  const t = copy[locale];
  const [direction, setDirection] = useState<BuildDirection<Id> | null>(null);
  const agent = `Codex · ${story.project}`;
  return (
    <StoryPlayback
      icon={<Icon aria-hidden="true" />}
      labels={{
        title: story.title,
        stages: story.title,
        play: t.play,
        pause: t.pause,
        replay: t.replay,
      }}
      onReplay={() => setDirection(null)}
      frames={[
        {
          tab: t.tabs[0],
          duration: Math.max(7500, Array.from(story.message).length * 30 + 2000),
          panel: (
            <StoryPanel
              icon={MessageSquareText}
              actor={`${story.author} → Codex`}
              title={t.compose}
            >
              <div className={styles.command}>
                <span>{t.setup}</span>
                <code>npx create-nexpress@latest {story.project}</code>
              </div>
              <StoryMessage message={story.message} sent={t.sent} />
            </StoryPanel>
          ),
        },
        {
          tab: t.tabs[1],
          choice: (advance) => (
            <StoryPanel icon={LayoutTemplate} actor={agent} title={story.compare}>
              <div className={styles.choices}>
                {story.directions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={styles.choice}
                    onClick={() => {
                      setDirection(option);
                      advance();
                    }}
                  >
                    <span className={styles.thumbnail}>
                      <Preview locale={locale} design={option.id} />
                    </span>
                    <span className={styles.choiceText}>
                      <strong>{option.name}</strong>
                      <small>{option.reason}</small>
                    </span>
                    <ArrowDownRight aria-hidden="true" />
                  </button>
                ))}
              </div>
            </StoryPanel>
          ),
        },
        {
          tab: t.tabs[2],
          duration: 3600,
          disabled: !direction,
          panel: direction && (
            <StoryPanel icon={MousePointer2} actor={t.selected} title={t.next}>
              <div className={styles.selection}>
                <Preview locale={locale} design={direction.id} />
                <div>
                  <strong>
                    <Check aria-hidden="true" />
                    {direction.name}
                  </strong>
                  <p>{direction.instruction}</p>
                </div>
              </div>
            </StoryPanel>
          ),
        },
        {
          tab: t.tabs[3],
          duration: 6800,
          disabled: !direction,
          panel: direction && (
            <StoryPanel icon={CodeXml} actor={agent} title={t.implementation}>
              <div className={styles.workspace}>
                <div className={styles.workspaceHeader}>
                  <span>{story.projectName}</span>
                  <strong>{direction.name}</strong>
                </div>
                <dl>
                  <div>
                    <dt>
                      <code>{story.theme}</code>
                    </dt>
                    <dd>{direction.build}</dd>
                  </div>
                  {story.work.map(({ surface, action }) => (
                    <div key={surface}>
                      <dt>
                        <code>{surface}</code>
                      </dt>
                      <dd>{action}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </StoryPanel>
          ),
        },
        {
          tab: t.tabs[4],
          duration: 4000,
          disabled: !direction,
          panel: direction && (
            <StoryPanel icon={MonitorCheck} actor={story.reviewer} title={t.verify}>
              <div className={styles.report}>
                <strong>
                  {story.projectName} · {direction.name}
                </strong>
                <ul>
                  {[...story.checks, { surface: t.layout, action: direction.check }].map(
                    ({ surface, action }) => (
                      <li key={surface}>
                        <Check aria-hidden="true" />
                        <div>
                          <strong>{surface}</strong>
                          {action}
                        </div>
                      </li>
                    ),
                  )}
                </ul>
                <a className={styles.resultLink} href={pagePath(locale, "build")}>
                  {t.guide}
                  <ArrowRight aria-hidden="true" />
                </a>
              </div>
            </StoryPanel>
          ),
        },
      ]}
    />
  );
}
