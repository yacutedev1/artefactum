"use client";

import { t, type Locale } from "@/lib/i18n";
import type { AchievementPublic } from "@/lib/types";

type Props = {
  locale: Locale;
  achievements: AchievementPublic[];
  streakCurrent?: number;
  streakBest?: number;
};

export default function AchievementVitrine({
  locale,
  achievements,
  streakCurrent = 0,
  streakBest = 0,
}: Props) {
  const unlocked = achievements.filter((a) => a.unlockedAt);
  const locked = achievements.filter((a) => !a.unlockedAt);

  return (
    <section className="vitrine" aria-labelledby="vitrine-title">
      <h2 id="vitrine-title">{t(locale, "vitrineTitle")}</h2>
      <p className="vitrine__sub">{t(locale, "vitrineSub")}</p>

      <p className="vitrine__streak">
        {t(locale, "streakLine", {
          n: streakCurrent,
          best: streakBest,
        })}
      </p>

      <div className="vitrine__shelf">
        {[...unlocked, ...locked].map((a) => {
          const open = Boolean(a.unlockedAt);
          return (
            <article
              key={a.id}
              className={`vitrine__piece ${open ? "is-unlocked" : "is-locked"}`}
            >
              <div className="vitrine__plinth" aria-hidden>
                <span className="vitrine__gem" />
              </div>
              <div className="vitrine__copy">
                <h3>{locale === "ru" ? a.titleRu : a.titleEn}</h3>
                <p>{locale === "ru" ? a.blurbRu : a.blurbEn}</p>
                {!open &&
                  typeof a.progress === "number" &&
                  typeof a.target === "number" && (
                    <p className="vitrine__progress">
                      {a.progress}/{a.target}
                    </p>
                  )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
