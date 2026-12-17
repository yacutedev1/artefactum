"use client";

import { formatCount, t, type Locale } from "@/lib/i18n";
import type { LeaderboardEntry } from "@/lib/types";

type Props = {
  locale: Locale;
  entries: LeaderboardEntry[];
  loading?: boolean;
  highlightUserId?: string | null;
};

export default function Leaderboard({
  locale,
  entries,
  loading,
  highlightUserId,
}: Props) {
  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h2 id="leaderboard-title">{t(locale, "leaderboardTitle")}</h2>
      <p className="leaderboard__sub">{t(locale, "leaderboardSub")}</p>
      {loading ? (
        <p className="leaderboard__empty">{t(locale, "leaderboardLoading")}</p>
      ) : entries.length === 0 ? (
        <p className="leaderboard__empty">{t(locale, "leaderboardEmpty")}</p>
      ) : (
        <ol className="leaderboard__list">
          {entries.map((e) => (
            <li
              key={e.userId}
              className={
                highlightUserId && e.userId === highlightUserId
                  ? "leaderboard__row is-you"
                  : "leaderboard__row"
              }
            >
              <span className="leaderboard__rank">#{e.rank}</span>
              <span className="leaderboard__name">{e.displayName}</span>
              <span className="leaderboard__stats">
                <strong>{formatCount(e.totalScore, locale)}</strong>
                <span>
                  {t(locale, "leaderboardMeta", {
                    games: formatCount(e.games, locale),
                    avg: formatCount(e.avgScore, locale),
                  })}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
