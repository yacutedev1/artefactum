"use client";

import dynamic from "next/dynamic";
import { formatCount, t, type Locale } from "@/lib/i18n";
import type { AuthUser, PublicGameStat, PublicRoundStat } from "@/lib/types";

const ResultsMap = dynamic(() => import("./ResultsMap"), {
  ssr: false,
  loading: () => <div className="guess-map guess-map--skeleton results-map__leaflet" />,
});

type Props = {
  locale: Locale;
  game: PublicGameStat;
  rounds: PublicRoundStat[];
  user: AuthUser | null;
  mode?: "results" | "review";
  onPlayAgain: () => void;
  onHome: () => void;
  onAccount?: () => void;
};

export default function GameResults({
  locale,
  game,
  rounds,
  user,
  mode = "results",
  onPlayAgain,
  onHome,
  onAccount,
}: Props) {
  const fmt = (n: number | null | undefined) =>
    formatCount(Math.round(n ?? 0), locale);

  return (
    <section className="results">
      <h1 className="results__title">
        {mode === "review" ? t(locale, "reviewTitle") : t(locale, "resultsTitle")}
      </h1>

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

      <div className="results__map-block">
        <h2>{t(locale, "mapTitle")}</h2>
        <p className="results__map-sub">{t(locale, "mapSub")}</p>
        <ResultsMap locale={locale} rounds={rounds} />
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

      {!user && mode === "results" && (
        <p className="results__save">{t(locale, "savePrompt")}</p>
      )}

      <div className="results__actions">
        <button type="button" className="btn btn-primary btn-cta" onClick={onPlayAgain}>
          {t(locale, "playAgain")}
        </button>
        {user && onAccount && (
          <button type="button" className="btn btn-ghost" onClick={onAccount}>
            {t(locale, "openAccount")}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onHome}>
          {t(locale, "backHome")}
        </button>
      </div>
    </section>
  );
}
