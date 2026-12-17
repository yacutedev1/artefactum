"use client";

import { formatCount, t, type Locale } from "@/lib/i18n";
import type { LeaderboardEntry } from "@/lib/types";

type Props = {
  locale: Locale;
  entries: LeaderboardEntry[];
  loading?: boolean;
  highlightUserId?: string | null;
  scope?: "all" | "mode";
  onScopeChange?: (scope: "all" | "mode") => void;
};

export default function Leaderboard({
  locale,
  entries,
  loading,
  highlightUserId,
  scope = "all",
  onScopeChange,
}: Props) {
  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h2 id="leaderboard-title">{t(locale, "leaderboardTitle")}</h2>
      <p className="leaderboard__sub">{t(locale, "leaderboardSub")}</p>
      {onScopeChange && (
        <div className="leaderboard__scope" role="group">
          <button
            type="button"
            className={`mode-chip ${scope === "all" ? "is-active" : ""}`}
            onClick={() => onScopeChange("all")}
          >
            {t(locale, "leaderboardAll")}
          </button>
          <button
            type="button"
            className={`mode-chip ${scope === "mode" ? "is-active" : ""}`}
            onClick={() => onScopeChange("mode")}
          >
            {t(locale, "leaderboardThisMode")}
          </button>
        </div>
      )}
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
