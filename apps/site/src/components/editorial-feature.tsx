import {
  ArrowRight,
  CalendarDays,
  Check,
  FilePenLine,
  Globe,
  Layers,
  MessageSquareText,
} from "lucide-react";
import Link from "next/link";
import { pagePath, type Locale } from "@/lib/locales";
import { StoryMessage, StoryPanel } from "./story-panel";
import { StoryPlayback } from "./story-playback";
import styles from "./editorial-feature.module.css";

const copy = {
  en: {
    title: "Turn one workshop page into a calendar your team can update.",
    intro:
      "The field recording workshop is growing. Ask your coding agent to add sessions to NexPress. Your team can then change a venue in Admin and publish the revised schedule.",
    guide: "Build the workshop calendar",
    translation: "Publish a Korean edition",
    player: {
      title: "Workshop calendar · Example",
      stages: "Workshop calendar steps",
      play: "Play calendar example",
      pause: "Pause calendar example",
      replay: "Replay calendar example",
    },
    tabs: ["Request", "Build", "Edit", "Verify"],
    toAgent: "Workshop organizer → coding agent",
    brief: "Give each session a place on the calendar",
    request:
      "Next month we’re running the workshop at two venues. Add a schedule so our team can enter the dates and change the meeting place for each session.",
    sent: "Brief delivered",
    agent: "Coding agent · NexPress project",
    model: "Build the session editor and public calendar",
    fields: "Admin fields",
    fieldNames: "Session name, date, venue",
    initialVenues: "First two sessions",
    editor: "Workshop organizer · NexPress Admin",
    edit: "Move the December 12 session",
    before: "Previous venue",
    after: "Venue to publish",
    published: "Organizer reviews the new venue and publishes",
    viewer: "Coding agent · Public page",
    verify: "Check both dates on the published calendar",
    month: "Dec",
    days: ["5", "12"],
    first: "Riverside Studio",
    previous: "Old Mill Hall",
    next: "Harbor Studio",
    result: "Only the December 12 venue changed.",
  },
  ko: {
    title: "워크숍 안내 페이지를 팀이 직접 관리하는 일정표로 키우세요.",
    intro:
      "현장 녹음 워크숍이 두 곳에서 열립니다. 코딩 에이전트에게 NexPress에 회차 관리 기능을 추가해 달라고 하세요. 이제 팀이 Admin에서 한 회차의 장소를 바꾸고 새 일정을 발행할 수 있습니다.",
    guide: "워크숍 일정표 제작 가이드",
    translation: "한국어판 발행 가이드",
    player: {
      title: "워크숍 일정표 · 예시",
      stages: "워크숍 일정표 제작 단계",
      play: "일정표 사례 재생",
      pause: "일정표 사례 일시정지",
      replay: "일정표 사례 다시 재생",
    },
    tabs: ["요청", "구현", "편집", "검증"],
    toAgent: "워크숍 담당자 → 코딩 에이전트",
    brief: "회차별 일정표를 요청합니다",
    request:
      "다음 달부터 워크숍을 두 장소에서 열어. 팀이 회차별로 날짜를 등록하고 모이는 장소를 바꿀 수 있게 일정표를 만들어 줘.",
    sent: "기획 전달 완료",
    agent: "코딩 에이전트 · NexPress 프로젝트",
    model: "회차 편집 화면과 공개 일정표를 만듭니다",
    fields: "Admin 입력 항목",
    fieldNames: "회차명, 날짜, 장소",
    initialVenues: "처음 등록한 두 회차",
    editor: "워크숍 담당자 · NexPress Admin",
    edit: "12월 12일 회차의 장소를 옮깁니다",
    before: "기존 장소",
    after: "발행할 장소",
    published: "담당자가 바뀐 장소를 확인하고 발행",
    viewer: "코딩 에이전트 · 공개 페이지",
    verify: "발행한 일정표에서 두 회차를 확인합니다",
    month: "12월",
    days: ["5일", "12일"],
    first: "강변 스튜디오",
    previous: "물레방앗간 홀",
    next: "항구 스튜디오",
    result: "12월 12일 회차의 장소만 바뀌었습니다.",
  },
};

export function EditorialFeature({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const guide = pagePath(locale, "build");
  const panels = [
    <StoryPanel key="request" icon={MessageSquareText} actor={t.toAgent} title={t.brief}>
      <StoryMessage message={t.request} sent={t.sent} />
    </StoryPanel>,
    <StoryPanel key="build" icon={Layers} actor={t.agent} title={t.model}>
      <div className={styles.sheet}>
        <div className={styles.sheetHead}>
          <Layers aria-hidden="true" />
          <code>workshop-sessions</code>
        </div>
        <dl className={styles.fieldList}>
          <div>
            <dt>{t.fields}</dt>
            <dd>{t.fieldNames}</dd>
          </div>
          <div>
            <dt>{t.initialVenues}</dt>
            <dd>
              {t.first}
              <br />
              {t.previous}
            </dd>
          </div>
        </dl>
      </div>
    </StoryPanel>,
    <StoryPanel key="edit" icon={FilePenLine} actor={t.editor} title={t.edit}>
      <div className={styles.sheet}>
        <dl className={styles.fieldList}>
          <div>
            <dt>{t.before}</dt>
            <dd>
              <del>{t.previous}</del>
            </dd>
          </div>
          <div>
            <dt>{t.after}</dt>
            <dd>
              <strong>{t.next}</strong>
            </dd>
          </div>
        </dl>
        <p className={styles.result}>
          <Check aria-hidden="true" />
          {t.published}
        </p>
      </div>
    </StoryPanel>,
    <StoryPanel key="verify" icon={Globe} actor={t.viewer} title={t.verify}>
      <div className={styles.schedule}>
        <div className={styles.sheetHead}>
          <Globe aria-hidden="true" />
          <code>/workshops</code>
        </div>
        <ul className={styles.dates} role="list">
          {[
            ["05", t.first],
            ["12", t.next],
          ].map(([day, venue], index) => (
            <li key={day}>
              <time dateTime={`2026-12-${day}`}>
                <span>{t.month}</span>
                <b>{t.days[index]}</b>
              </time>
              <span>{venue}</span>
            </li>
          ))}
        </ul>
        <p className={styles.result}>
          <Check aria-hidden="true" />
          {t.result}
        </p>
      </div>
    </StoryPanel>,
  ];
  return (
    <section
      id="team-editing"
      className={`section ${styles.section}`}
      aria-labelledby="team-editing-title"
    >
      <div className={`shell ${styles.layout}`}>
        <header>
          <h2 id="team-editing-title">{t.title}</h2>
          <p className="section-intro">{t.intro}</p>
          <div className={styles.links}>
            <Link className="text-link" href={`${guide}#workshops`}>
              {t.guide} <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="text-link" href={`${guide}#translations`}>
              {t.translation} <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </header>
        <StoryPlayback
          icon={<CalendarDays aria-hidden="true" />}
          labels={t.player}
          frames={panels.map((panel, index) => ({
            panel,
            tab: t.tabs[index],
            duration: index === 0 ? 7000 : 5600,
          }))}
        />
      </div>
    </section>
  );
}
