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

      <div className="vitrine__streak">
        <span>
          {t(locale, "streakLine", {
            n: streakCurrent,
            best: streakBest,
          })}
        </span>
      </div>

      <div className="vitrine__shelf">
        {unlocked.map((a) => (
          <article key={a.id} className="vitrine__piece is-unlocked">
            <div className="vitrine__plinth" aria-hidden />
            <h3>{locale === "ru" ? a.titleRu : a.titleEn}</h3>
            <p>{locale === "ru" ? a.blurbRu : a.blurbEn}</p>
          </article>
        ))}
        {locked.map((a) => (
          <article key={a.id} className="vitrine__piece is-locked">
            <div className="vitrine__plinth" aria-hidden />
            <h3>{locale === "ru" ? a.titleRu : a.titleEn}</h3>
            <p>{locale === "ru" ? a.blurbRu : a.blurbEn}</p>
            {typeof a.progress === "number" && typeof a.target === "number" && (
              <p className="vitrine__progress">
                {a.progress}/{a.target}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
