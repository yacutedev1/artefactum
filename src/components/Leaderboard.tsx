"use client";

import { formatCount, t, type Locale } from "@/lib/i18n";
import type { DailyLeaderboardEntry, LeaderboardEntry } from "@/lib/types";

export type LeaderboardScope =
  | "all"
  | "mode"
  | "season"
  | "month"
  | "daily";

type Props = {
  locale: Locale;
  entries: LeaderboardEntry[];
  dailyEntries?: DailyLeaderboardEntry[];
  dailyDayKey?: string | null;
  loading?: boolean;
  highlightUserId?: string | null;
  scope?: LeaderboardScope;
  onScopeChange?: (scope: LeaderboardScope) => void;
  seasonLabel?: string | null;
  onPlayDaily?: () => void;
};

export default function Leaderboard({
  locale,
  entries,
  dailyEntries = [],
  dailyDayKey,
  loading,
  highlightUserId,
  scope = "all",
  onScopeChange,
  seasonLabel,
  onPlayDaily,
}: Props) {
  const isDaily = scope === "daily";

  return (
    <section className="leaderboard" aria-labelledby="leaderboard-title">
      <h2 id="leaderboard-title">{t(locale, "leaderboardTitle")}</h2>
      <p className="leaderboard__sub">
        {isDaily
          ? t(locale, "dailyBoardSub", {
              day: dailyDayKey || "UTC",
            })
          : scope === "season" || scope === "month"
            ? seasonLabel || t(locale, "leaderboardSub")
            : t(locale, "leaderboardSub")}
      </p>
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
            className={`mode-chip ${scope === "daily" ? "is-active" : ""}`}
            onClick={() => onScopeChange("daily")}
          >
            {t(locale, "leaderboardDaily")}
          </button>
          <button
            type="button"
            className={`mode-chip ${scope === "mode" ? "is-active" : ""}`}
            onClick={() => onScopeChange("mode")}
          >
            {t(locale, "leaderboardThisMode")}
          </button>
          <button
            type="button"
            className={`mode-chip ${scope === "month" ? "is-active" : ""}`}
            onClick={() => onScopeChange("month")}
          >
            {t(locale, "leaderboardMonth")}
          </button>
          <button
            type="button"
            className={`mode-chip ${scope === "season" ? "is-active" : ""}`}
            onClick={() => onScopeChange("season")}
          >
            {t(locale, "leaderboardSeason")}
          </button>
        </div>
      )}

      {isDaily && onPlayDaily && (
        <div className="leaderboard__daily-cta">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onPlayDaily}
          >
            {t(locale, "dailyPlay")}
          </button>
        </div>
      )}

      {loading ? (
        <p className="leaderboard__empty">{t(locale, "leaderboardLoading")}</p>
      ) : isDaily ? (
        dailyEntries.length === 0 ? (
          <p className="leaderboard__empty">{t(locale, "dailyBoardEmpty")}</p>
        ) : (
          <ol className="leaderboard__list">
            {dailyEntries.map((e) => (
              <li
                key={`${e.rank}-${e.displayName}-${e.userId ?? "g"}`}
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
                    {formatCount(e.distanceKm, locale)} {t(locale, "km")} · ±
                    {formatCount(e.yearDelta, locale)}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )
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
