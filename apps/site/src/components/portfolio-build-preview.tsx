import type { Locale } from "@/lib/locales";
import styles from "./portfolio-build-preview.module.css";

const labels = {
  en: {
    studio: "Studio Gyeol",
    chair: "Still Chair",
    lamp: "Pleat Lamp",
    furniture: "Furniture design",
    lighting: "Lighting design",
    study: "Seat study",
    next: "Next",
  },
  ko: {
    studio: "결 스튜디오",
    chair: "고요 의자",
    lamp: "주름 조명",
    furniture: "가구 디자인",
    lighting: "조명 디자인",
    study: "좌판 스케치",
    next: "다음 작품",
  },
};

export function PortfolioBuildPreview({ locale, design }: { locale: Locale; design: string }) {
  const t = labels[locale];
  return (
    <span className={styles.sample} data-design={design} aria-hidden="true">
      <span className={styles.sheet}>
        <span className={styles.masthead}>{t.studio}</span>
        {design === "gallery" ? (
          <span className={styles.gallery}>
            <span>
              <span className={styles.poster}>
                <i className={styles.chair} />
              </span>
              <span>{t.chair}</span>
            </span>
            <span>
              <span className={styles.poster}>
                <i className={styles.lamp} />
              </span>
              <span>{t.lamp}</span>
            </span>
          </span>
        ) : design === "archive" ? (
          <span className={styles.archive}>
            <span>
              <b>2025</b>
              <span>
                {t.lamp}
                <small>{t.lighting}</small>
              </span>
            </span>
            <span>
              <b>2024</b>
              <span>
                {t.chair}
                <small>{t.furniture}</small>
              </span>
            </span>
          </span>
        ) : (
          <span className={styles.process}>
            <span className={styles.sketch}>
              <i className={styles.chair} />
            </span>
            <span className={styles.caption}>
              <small>{t.study}</small>
              {t.chair}
            </span>
            <span className={styles.next}>
              {t.next} → {t.lamp}
            </span>
          </span>
        )}
      </span>
    </span>
  );
}
