"use client";

import { useEffect, useState } from "react";
import AchievementVitrine from "./AchievementVitrine";
import { formatCount, t, type Locale } from "@/lib/i18n";
import type { AchievementPublic, AuthUser, PublicGameStat } from "@/lib/types";

type Props = {
  locale: Locale;
  user: AuthUser;
  history: PublicGameStat[];
  loadingGameId: string | null;
  onOpenGame: (gameId: string) => void;
  onBack: () => void;
  onPlay: () => void;
};

function formatWhen(iso: string | null, locale: Locale): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === "ru" ? "ru-RU" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AccountView({
  locale,
  user,
  history,
  loadingGameId,
  onOpenGame,
  onBack,
  onPlay,
}: Props) {
  const fmt = (n: number | null | undefined) =>
    formatCount(Math.round(n ?? 0), locale);
  const [achievements, setAchievements] = useState<AchievementPublic[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/achievements", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setAchievements((data.achievements as AchievementPublic[]) ?? []);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  return (
    <section className="account">
      <h1 className="account__title">{t(locale, "accountTitle")}</h1>
      <p className="account__who">
        {t(locale, "signedInAs", {
          email: user.displayName || user.email,
        })}
      </p>

      <AchievementVitrine
        locale={locale}
        achievements={achievements}
        streakCurrent={user.streakCurrent}
        streakBest={user.streakBest}
      />

      <div className="account__history">
        <h2>{t(locale, "historyTitle")}</h2>
        {history.length === 0 ? (
          <p className="account__empty">{t(locale, "historyEmpty")}</p>
        ) : (
          <ul className="account__list">
            {history.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  className="account__game"
                  disabled={loadingGameId === g.id}
                  onClick={() => onOpenGame(g.id)}
                >
                  <span className="account__game-main">
                    <strong>{fmt(g.totalScore)}</strong>
                    <span>
                      {g.roundCount}/{g.roundsPerGame} · {t(locale, "score")}
                    </span>
                  </span>
                  <span className="account__game-meta">
                    {t(locale, "accountGameMeta", {
                      geo: fmt(g.avgGeo),
                      time: fmt(g.avgTime),
                      best: fmt(g.bestRoundScore),
                    })}
                  </span>
                  <span className="account__game-when">
                    {formatWhen(g.finishedAt || g.startedAt, locale)}
                  </span>
                  <span className="account__game-cta">
                    {loadingGameId === g.id
                      ? t(locale, "loading")
                      : t(locale, "accountOpenMap")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="account__actions">
        <button type="button" className="btn btn-primary btn-cta" onClick={onPlay}>
          {t(locale, "play")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {t(locale, "backHome")}
        </button>
      </div>
    </section>
  );
}
