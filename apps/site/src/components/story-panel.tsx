import { ArrowUp, Check, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import styles from "./story-playback.module.css";

export function StoryPanel({
  icon: Icon,
  actor,
  title,
  children,
}: {
  icon: LucideIcon;
  actor: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.screen}>
      <div className={styles.screenHead}>
        <span className={styles.appIcon}>
          <Icon aria-hidden="true" />
        </span>
        <div>
          <div className={styles.actor}>{actor}</div>
          <strong className={styles.screenTitle}>{title}</strong>
        </div>
      </div>
      {children}
    </div>
  );
}

export function StoryMessage({ message, sent }: { message: string; sent: string }) {
  return (
    <div
      className={styles.composer}
      style={
        {
          "--np-story-sent-delay": `${Math.max(4750, Array.from(message).length * 30 + 600)}ms`,
        } as CSSProperties
      }
    >
      <div className={styles.message}>
        <span className="sr-only">{message}</span>
        <span aria-hidden="true">
          {Array.from(message, (letter, i) => (
            <span key={i} className={styles.letter} style={{ "--np-letter": i } as CSSProperties}>
              {letter}
            </span>
          ))}
        </span>
      </div>
      <div className={styles.sendRow}>
        <span className={styles.sent}>
          <Check aria-hidden="true" />
          {sent}
        </span>
        <span className={styles.send}>
          <ArrowUp aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
