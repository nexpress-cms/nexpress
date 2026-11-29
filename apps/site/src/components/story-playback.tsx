"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./story-playback.module.css";

const reducedMotion = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(reducedMotion);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

type Frame = { tab: string; disabled?: boolean } & (
  | { duration: number; panel: ReactNode; choice?: never }
  | { choice: (advance: () => void) => ReactNode; duration?: never; panel?: never }
);

export function StoryPlayback({
  frames,
  labels,
  icon,
  onReplay,
}: {
  frames: Frame[];
  icon: ReactNode;
  onReplay?: () => void;
  labels: { title: string; stages: string; play: string; pause: string; replay: string };
}) {
  const id = useId();
  const player = useRef<HTMLFieldSetElement>(null);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"playing" | "paused" | "selected" | "finished">("playing");
  const [visible, setVisible] = useState(false);
  const reduce = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(reducedMotion).matches,
    () => null,
  );

  useEffect(() => {
    const element = player.current;
    if (!element) return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        sync();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const choosing = Boolean(frames[step].choice);
  const playing = mode === "playing" && !choosing;
  const replay = mode === "finished" || (mode === "selected" && step === frames.length - 1);
  const control = replay ? labels.replay : playing ? labels.pause : labels.play;
  const ControlIcon = replay ? RotateCcw : playing ? Pause : Play;

  return (
    <fieldset
      ref={player}
      className={styles.player}
      data-animated={reduce === false && !choosing && (playing || mode === "paused")}
      style={
        {
          "--np-story-state": playing && visible ? "running" : "paused",
          "--np-story-duration": `${frames[step].duration ?? 0}ms`,
        } as CSSProperties
      }
    >
      <legend className="sr-only">{labels.stages}</legend>
      <div className={styles.toolbar}>
        <span>
          {icon}
          {labels.title}
        </span>
        {reduce === false && !choosing && (
          <button
            type="button"
            aria-label={control}
            title={control}
            onClick={() => {
              if (replay) {
                setStep(0);
                onReplay?.();
              }
              setMode(playing ? "paused" : "playing");
            }}
          >
            <ControlIcon aria-hidden="true" />
          </button>
        )}
      </div>
      <div
        className={styles.viewport}
        onFocusCapture={() => {
          if (!choosing && playing) setMode("paused");
        }}
      >
        {frames.map(({ tab, panel, choice }, index) => (
          <div
            key={tab}
            className={styles.frame}
            data-frame={index}
            data-active={index === step}
            role="group"
            aria-label={tab}
          >
            {choice
              ? choice(() => {
                  setStep(index + 1);
                  setMode("playing");
                  // The choice control leaves the visible panel. Keep keyboard focus in the player.
                  requestAnimationFrame(() =>
                    document
                      .getElementById(`${id}-stage-${index + 1}`)
                      ?.focus({ preventScroll: true }),
                  );
                })
              : panel}
          </div>
        ))}
      </div>
      <div className={styles.clockTrack} aria-hidden="true">
        <span
          key={step}
          className={styles.clock}
          onAnimationEnd={() => {
            if (!playing || reduce !== false) return;
            if (step === frames.length - 1) setMode("finished");
            else setStep(step + 1);
          }}
        />
      </div>
      <div className={styles.steps}>
        {frames.map(({ tab, disabled }, index) => (
          <label key={tab}>
            <input
              className="sr-only"
              type="radio"
              id={`${id}-stage-${index}`}
              name={id}
              value={index}
              disabled={disabled}
              checked={index === step}
              onChange={() => {
                setStep(index);
                setMode("selected");
              }}
            />
            <span>{tab}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
