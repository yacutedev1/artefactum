"use client";

import { formatCount, t, type Locale } from "@/lib/i18n";
import type { AuthUser, PublicGameStat, PublicRoundStat } from "@/lib/types";

type Props = {
  locale: Locale;
  game: PublicGameStat;
  rounds: PublicRoundStat[];
  user: AuthUser | null;
  history: PublicGameStat[];
  onPlayAgain: () => void;
  onHome: () => void;
};

export default function GameResults({
  locale,
  game,
  rounds,
  user,
  history,
  onPlayAgain,
  onHome,
}: Props) {
  const fmt = (n: number | null | undefined) =>
    formatCount(Math.round(n ?? 0), locale);

  return (
    <section className="results">
      <h1 className="results__title">{t(locale, "resultsTitle")}</h1>

      <div className="results__hero">
        <p className="results__total-label">{t(locale, "resultsTotal")}</p>
        <p className="results__total">{fmt(game.totalScore)}</p>
      </div>

      <div className="results__grid">
        <div>
          <p className="results__k">{t(locale, "resultsAvgGeo")}</p>
          <p className="results__v">{fmt(game.avgGeo)}</p>
        </div>
        <div>
          <p className="results__k">{t(locale, "resultsAvgTime")}</p>
          <p className="results__v">{fmt(game.avgTime)}</p>
        </div>
        <div>
          <p className="results__k">{t(locale, "resultsBest")}</p>
          <p className="results__v">{fmt(game.bestRoundScore)}</p>
        </div>
        <div>
          <p className="results__k">{t(locale, "resultsWorst")}</p>
          <p className="results__v">{fmt(game.worstRoundScore)}</p>
        </div>
      </div>

      <div className="results__rounds">
        <h2>{t(locale, "resultsRounds")}</h2>
        <ol>
          {rounds.map((r) => (
            <li key={r.roundNumber}>
              <span>
                #{r.roundNumber}
                {r.artifactTitle ? ` · ${r.artifactTitle}` : ""}
              </span>
              <strong>{fmt(r.totalScore)}</strong>
            </li>
          ))}
        </ol>
      </div>

      {!user && <p className="results__save">{t(locale, "savePrompt")}</p>}

      {user && (
        <div className="results__history">
          <h2>{t(locale, "historyTitle")}</h2>
          {history.length === 0 ? (
            <p>{t(locale, "historyEmpty")}</p>
          ) : (
            <ul>
              {history.map((g) => (
                <li key={g.id}>
                  {t(locale, "historyScore", {
                    score: formatCount(g.totalScore, locale),
                    rounds: g.roundCount,
                  })}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="results__actions">
        <button type="button" className="btn btn-primary btn-cta" onClick={onPlayAgain}>
          {t(locale, "playAgain")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onHome}>
          {t(locale, "backHome")}
        </button>
      </div>
    </section>
  );
}
