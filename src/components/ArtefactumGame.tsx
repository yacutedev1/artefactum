"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import AccountView from "./AccountView";
import ArtifactGallery from "./ArtifactGallery";
import AuthPanel from "./AuthPanel";
import GameResults from "./GameResults";
import LanguageToggle from "./LanguageToggle";
import Leaderboard from "./Leaderboard";
import ModePicker from "./ModePicker";
import YearTimeline from "./YearTimeline";
import {
  CLASSIC_MODE,
  MODE_STORAGE_KEY,
  modeKey,
  normalizeMode,
  type GameMode,
} from "@/lib/game-modes";
import {
  formatCount,
  GUEST_GAME_KEY,
  LANG_STORAGE_KEY,
  t,
  type Locale,
} from "@/lib/i18n";
import { HINT_COST } from "@/lib/scoring";
import type {
  ArtifactRound,
  AuthUser,
  CatalogStats,
  HintId,
  LeaderboardEntry,
  PublicGameStat,
  PublicRoundStat,
  ScoreRoundResponse,
  ScoreResult,
} from "@/lib/types";

const GuessMap = dynamic(() => import("./GuessMap"), {
  ssr: false,
  loading: () => <div className="guess-map guess-map--skeleton" />,
});

type Phase =
  | "landing"
  | "account"
  | "playing"
  | "revealed"
  | "results"
  | "review";

function formatYear(y: number, locale: Locale): string {
  if (y < 0) {
    return locale === "ru" ? `${Math.abs(y)} до н.э.` : `${Math.abs(y)} BCE`;
  }
  return locale === "ru" ? `${y} н.э.` : `${y} CE`;
}

function museumLabel(source: ArtifactRound["source"], locale: Locale): string {
  return source === "met" ? t(locale, "fromMet") : t(locale, "fromCleveland");
}

export default function ArtefactumGame() {
  const [locale, setLocale] = useState<Locale>("ru");
  const [phase, setPhase] = useState<Phase>("landing");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [artifact, setArtifact] = useState<ArtifactRound | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guess, setGuess] = useState<{ lat: number; lng: number } | null>(null);
  const [year, setYear] = useState(500);
  const [hintsUsed, setHintsUsed] = useState<HintId[]>([]);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [game, setGame] = useState<PublicGameStat | null>(null);
  const [roundScores, setRoundScores] = useState<PublicRoundStat[]>([]);
  const [history, setHistory] = useState<PublicGameStat[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [catalog, setCatalog] = useState<CatalogStats | null>(null);
  const [gameFinished, setGameFinished] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardScope, setLeaderboardScope] = useState<"all" | "mode">(
    "all",
  );
  const [loadingGameId, setLoadingGameId] = useState<string | null>(null);
  const [mode, setMode] = useState<GameMode>(CLASSIC_MODE);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) as Locale | null;
      if (saved === "ru" || saved === "en") setLocale(saved);
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
      if (savedMode) setMode(normalizeMode(JSON.parse(savedMode)));
    } catch {
      /* ignore */
    }
  }, []);

  const changeMode = useCallback((next: GameMode) => {
    const normalized = normalizeMode(next);
    setMode(normalized);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) setUser((data.user as AuthUser | null) ?? null);
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/catalog", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || cancelled) return;
        setCatalog(data as CatalogStats);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const qs =
        leaderboardScope === "mode"
          ? `?scope=mode&modeKey=${encodeURIComponent(modeKey(mode))}`
          : "";
      const res = await fetch(`/api/leaderboard${qs}`, { cache: "no-store" });
      if (!res.ok) {
        setLeaderboard([]);
        return;
      }
      const data = await res.json();
      setLeaderboard((data.entries as LeaderboardEntry[]) ?? []);
    } catch {
      setLeaderboard([]);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [leaderboardScope, mode]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/games/history", { cache: "no-store" });
      if (!res.ok) {
        setHistory([]);
        return;
      }
      const data = await res.json();
      setHistory((data.games as PublicGameStat[]) ?? []);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadHistory();
    } else {
      setHistory([]);
    }
  }, [user, loadHistory]);

  const changeLocale = useCallback((next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const resetRoundState = () => {
    setArtifact(null);
    setGuess(null);
    setYear(500);
    setHintsUsed([]);
    setResult(null);
    setError(null);
  };

  const persistGuestSnapshot = useCallback(
    (nextGame: PublicGameStat | null, rounds: PublicRoundStat[]) => {
      try {
        if (!user && nextGame) {
          localStorage.setItem(
            GUEST_GAME_KEY,
            JSON.stringify({ game: nextGame, rounds }),
          );
        } else {
          localStorage.removeItem(GUEST_GAME_KEY);
        }
      } catch {
        /* ignore */
      }
    },
    [user],
  );

  const startNewGame = useCallback(async () => {
    setLoading(true);
    setError(null);
    setGameFinished(false);
    setRoundScores([]);
    resetRoundState();
    try {
      const startRes = await fetch("/api/games/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const startData = await startRes.json();
      if (!startRes.ok) throw new Error(startData.error || "start failed");
      const nextGame = startData.game as PublicGameStat;
      setGame(nextGame);

      const res = await fetch(
        `/api/artifact?gameId=${encodeURIComponent(nextGame.id)}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setArtifact(data as ArtifactRound);
      setPhase("playing");
      persistGuestSnapshot(nextGame, []);
    } catch {
      setError(t(locale, "error"));
      setPhase("landing");
    } finally {
      setLoading(false);
    }
  }, [locale, persistGuestSnapshot, mode]);

  const loadNextArtifact = useCallback(async () => {
    if (!game || gameFinished) return;
    setLoading(true);
    setError(null);
    resetRoundState();
    try {
      const res = await fetch(
        `/api/artifact?gameId=${encodeURIComponent(game.id)}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setArtifact(data as ArtifactRound);
      setPhase("playing");
    } catch {
      setError(t(locale, "error"));
      setPhase("playing");
    } finally {
      setLoading(false);
    }
  }, [game, gameFinished, locale]);

  const revealHint = useCallback(
    (id: HintId) => {
      if (!artifact || hintsUsed.includes(id) || phase !== "playing") return;
      setHintsUsed((prev) => [...prev, id]);
    },
    [artifact, hintsUsed, phase],
  );

  const mapRoundError = useCallback(
    (status: number, code?: string) => {
      switch (code) {
        case "missing_fields":
          return t(locale, "roundMissing");
        case "invalid_guess":
          return t(locale, "roundInvalidGuess");
        case "invalid_token":
          return t(locale, "roundInvalidToken");
        case "game_not_found":
          return t(locale, "roundNotFound");
        case "round_conflict":
          return t(locale, "roundConflict");
        case "game_finished":
          return t(locale, "roundFinished");
        case "db_unavailable":
          return t(locale, "roundDbUnavailable");
        default:
          return status === 404
            ? t(locale, "roundNotFound")
            : t(locale, "roundError");
      }
    },
    [locale],
  );

  const activeScoring =
    game?.mode?.scoring ?? mode.scoring;
  const needPlace = activeScoring !== "time";
  const needTime = activeScoring !== "place";

  const submitGuess = useCallback(async () => {
    if (!artifact || !game || submitting) return;
    if (needPlace && !guess) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        gameId: game.id,
        token: artifact.token,
        hintsUsed,
        artifactTitle: artifact.title,
        artifactSource: artifact.source,
      };
      if (needPlace && guess) {
        payload.lat = guess.lat;
        payload.lng = guess.lng;
      }
      if (needTime) payload.year = year;
      const res = await fetch("/api/games/round", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let data: ScoreRoundResponse & { error?: string; code?: string } =
        {} as ScoreRoundResponse;
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {} as typeof data;
      }
      if (!res.ok) {
        setError(mapRoundError(res.status, data.code));
        return;
      }
      const scored = data as ScoreRoundResponse;
      setResult(scored);
      setGame(scored.game);
      const nextRounds = scored.rounds
        ? scored.rounds
        : [...roundScores, scored.round];
      setRoundScores(nextRounds);
      setGameFinished(Boolean(scored.finished));
      setPhase("revealed");
      persistGuestSnapshot(scored.game, nextRounds);
      if (scored.finished) {
        void loadLeaderboard();
        if (user) void loadHistory();
      }
    } catch {
      setError(t(locale, "roundError"));
    } finally {
      setSubmitting(false);
    }
  }, [
    artifact,
    guess,
    game,
    year,
    hintsUsed,
    submitting,
    locale,
    roundScores,
    persistGuestSnapshot,
    user,
    loadHistory,
    loadLeaderboard,
    mapRoundError,
    needPlace,
    needTime,
  ]);

  useEffect(() => {
    if (phase !== "revealed") return;
    const id = window.setTimeout(() => {
      document
        .querySelector(".reveal")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(id);
  }, [phase, result]);

  const roundsPerGame = game?.roundsPerGame ?? mode.rounds;
  const canGuess =
    phase === "playing" && !loading && (!needPlace || Boolean(guess));

  const scoreTone = useMemo(() => {
    if (!result) return "";
    const maxLike = activeScoring === "both" ? 8500 : 4000;
    const closeLike = activeScoring === "both" ? 5000 : 2500;
    if (result.total >= maxLike) return "perfect";
    if (result.total >= closeLike) return "close";
    return "far";
  }, [result, activeScoring]);

  const showStickyAction =
    phase === "playing" || (phase === "revealed" && Boolean(result));

  const currentRoundNumber =
    (game?.roundCount ?? 0) + (phase === "revealed" ? 0 : 1);
  const displayRound =
    phase === "revealed"
      ? (game?.roundCount ?? 1)
      : Math.min(Math.max(currentRoundNumber, 1), roundsPerGame);

  const goHome = () => {
    setPhase("landing");
    setGame(null);
    setRoundScores([]);
    setGameFinished(false);
    resetRoundState();
    void loadLeaderboard();
  };

  const openResults = () => {
    setPhase("results");
  };

  const openAccount = () => {
    setPhase("account");
    if (user) void loadHistory();
  };

  const openGameReview = useCallback(
    async (gameId: string) => {
      setLoadingGameId(gameId);
      setError(null);
      try {
        const res = await fetch(
          `/api/games/history?gameId=${encodeURIComponent(gameId)}`,
          { cache: "no-store" },
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        setGame(data.game as PublicGameStat);
        setRoundScores((data.rounds as PublicRoundStat[]) ?? []);
        setPhase("review");
      } catch {
        setError(t(locale, "roundError"));
      } finally {
        setLoadingGameId(null);
      }
    },
    [locale],
  );

  return (
    <div className={`app-shell phase-${phase}`}>
      <div className="atmosphere" aria-hidden />
      <header className="topbar">
        <div className="brand-lockup">
          <button
            type="button"
            className="brand brand--btn"
            onClick={goHome}
          >
            {t(locale, "brand")}
          </button>
          {phase !== "landing" &&
            phase !== "results" &&
            phase !== "account" &&
            phase !== "review" &&
            game && (
              <p className="session-meta">
                {t(locale, "session")}:{" "}
                {game.totalScore.toLocaleString(
                  locale === "ru" ? "ru-RU" : "en-US",
                )}
                {" · "}
                {t(locale, "roundOf", {
                  i: displayRound,
                  n: roundsPerGame,
                })}
              </p>
            )}
        </div>
        <div className="topbar__right">
          {authReady && user && phase !== "landing" && phase !== "account" && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={openAccount}
            >
              {t(locale, "openAccount")}
            </button>
          )}
          {authReady && (
            <AuthPanel locale={locale} user={user} onAuth={setUser} compact />
          )}
          <LanguageToggle locale={locale} onChange={changeLocale} />
        </div>
      </header>

      {phase === "landing" && (
        <section className="landing">
          <h1 className="hero-brand">{t(locale, "brand")}</h1>
          <p className="catalog-line">
            {catalog
              ? t(locale, "catalogLine", {
                  total: formatCount(catalog.total, locale),
                  met: formatCount(catalog.met, locale),
                  cleveland: formatCount(catalog.cleveland, locale),
                })
              : t(locale, "catalogLoading")}
          </p>
          <p className="play-limit">
            {t(locale, user ? "playLimitSignedIn" : "playLimit", {
              n: mode.rounds,
            })}
          </p>
          {user ? (
            <p className="guest-note">
              {t(locale, "signedInAs", {
                email: user.displayName || user.email,
              })}
            </p>
          ) : (
            <p className="guest-note">{t(locale, "guestNote")}</p>
          )}
          <ModePicker locale={locale} mode={mode} onChange={changeMode} />
          <div className="landing-cta">
            <button
              type="button"
              className="btn btn-primary btn-cta"
              disabled={loading || !authReady}
              onClick={startNewGame}
            >
              {user ? t(locale, "play") : t(locale, "playGuest")}
            </button>
            {user && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={openAccount}
              >
                {t(locale, "openAccount")}
              </button>
            )}
          </div>
          {!user && authReady && (
            <div className="landing-auth">
              <AuthPanel locale={locale} user={user} onAuth={setUser} />
            </div>
          )}
          <Leaderboard
            locale={locale}
            entries={leaderboard}
            loading={leaderboardLoading}
            highlightUserId={user?.id}
            scope={leaderboardScope}
            onScopeChange={setLeaderboardScope}
          />
        </section>
      )}

      {phase === "account" && user && (
        <AccountView
          locale={locale}
          user={user}
          history={history}
          loadingGameId={loadingGameId}
          onOpenGame={openGameReview}
          onBack={goHome}
          onPlay={startNewGame}
        />
      )}

      {(phase === "results" || phase === "review") && game && (
        <GameResults
          locale={locale}
          game={game}
          rounds={roundScores}
          user={user}
          mode={phase === "review" ? "review" : "results"}
          onPlayAgain={startNewGame}
          onHome={goHome}
          onAccount={user ? openAccount : undefined}
        />
      )}

      {(phase === "playing" || phase === "revealed") && (
        <main
          className={`play-surface ${showStickyAction ? "play-surface--sticky" : ""}`}
        >
          <section className="artifact-pane">
            {loading && <p className="status-line">{t(locale, "loading")}</p>}
            {error && !loading && (
              <div className="status-block">
                <p>{error}</p>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={gameFinished ? openResults : loadNextArtifact}
                >
                  {t(locale, "retry")}
                </button>
              </div>
            )}
            {artifact && !loading && (
              <>
                <ArtifactGallery
                  images={artifact.imageUrls?.length ? artifact.imageUrls : []}
                  alt={artifact.title}
                  photoOf={t(locale, "photoOf")}
                  zoomHint={t(locale, "zoomHint")}
                  prevLabel={t(locale, "prevPhoto")}
                  nextLabel={t(locale, "nextPhoto")}
                  zoomInLabel={t(locale, "zoomIn")}
                  zoomOutLabel={t(locale, "zoomOut")}
                  largerViewLabel={t(locale, "largerView")}
                  closeLabel={t(locale, "closeView")}
                />
                <div className="artifact-meta">
                  <h2 className="artifact-title">{artifact.title}</h2>
                  {artifact.medium && (
                    <p className="artifact-medium">
                      {t(locale, "medium")}: {artifact.medium}
                    </p>
                  )}
                  <p className="artifact-source">
                    {museumLabel(artifact.source, locale)}
                  </p>
                </div>
              </>
            )}
          </section>

          <section className="guess-pane">
            {needPlace ? (
              <div className="map-wrap">
                <GuessMap
                  guess={guess}
                  answer={
                    result
                      ? { lat: result.answer.lat, lng: result.answer.lng }
                      : null
                  }
                  onPick={(lat, lng) => {
                    if (phase === "playing") setGuess({ lat, lng });
                  }}
                  interactive={phase === "playing"}
                />
                {phase === "playing" && !guess && (
                  <p className="map-hint">{t(locale, "dropPin")}</p>
                )}
              </div>
            ) : (
              phase === "playing" && (
                <p className="mode-scoring-hint">{t(locale, "timeOnlyHint")}</p>
              )
            )}

            {needTime ? (
              <YearTimeline
                value={year}
                onChange={setYear}
                disabled={phase !== "playing"}
                label={t(locale, "pickYear")}
                formatYear={(y) => formatYear(y, locale)}
              />
            ) : (
              phase === "playing" && (
                <p className="mode-scoring-hint">{t(locale, "placeOnlyHint")}</p>
              )
            )}

            {phase === "revealed" && result && !needPlace && (
              <div className="map-wrap">
                <GuessMap
                  guess={null}
                  answer={{ lat: result.answer.lat, lng: result.answer.lng }}
                  onPick={() => {}}
                  interactive={false}
                />
              </div>
            )}

            {phase === "playing" && artifact && (
              <div className="hints-row">
                <button
                  type="button"
                  className="btn btn-hint"
                  disabled={hintsUsed.includes("region")}
                  onClick={() => revealHint("region")}
                >
                  {t(locale, "hintRegion")}{" "}
                  <span>{t(locale, "hintCost", { n: HINT_COST.region })}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-hint"
                  disabled={hintsUsed.includes("era")}
                  onClick={() => revealHint("era")}
                >
                  {t(locale, "hintEra")}{" "}
                  <span>{t(locale, "hintCost", { n: HINT_COST.era })}</span>
                </button>
              </div>
            )}

            {phase === "playing" && artifact && hintsUsed.length > 0 && (
              <div className="hint-reveal">
                {hintsUsed.includes("region") && (
                  <p>
                    <strong>{t(locale, "region")}:</strong> {artifact.regionHint}
                  </p>
                )}
                {hintsUsed.includes("era") && (
                  <p>
                    <strong>{t(locale, "era")}:</strong> {artifact.eraHint}
                  </p>
                )}
              </div>
            )}

            {phase === "revealed" && result && (
              <div className={`reveal reveal--${scoreTone}`}>
                <div className="reveal__score">
                  <span className="reveal__total">
                    {result.total.toLocaleString()}
                  </span>
                  <span className="reveal__label">{t(locale, "score")}</span>
                </div>
                <div className="reveal__breakdown">
                  {needPlace && (
                    <p>
                      {t(locale, "geo")}: {result.geoScore} ·{" "}
                      {result.distanceKm} {t(locale, "km")}
                    </p>
                  )}
                  {needTime && (
                    <p>
                      {t(locale, "time")}: {result.timeScore} ·{" "}
                      {t(locale, "yearOff")}: {result.yearDelta}
                    </p>
                  )}
                  {result.hintPenalty > 0 && (
                    <p>{t(locale, "hintCost", { n: result.hintPenalty })}</p>
                  )}
                </div>
                <div className="reveal__answer">
                  <p className="reveal__kicker">{t(locale, "reveal")}</p>
                  <p>
                    {t(locale, "madeIn")} {result.answer.placeLabel}
                  </p>
                  <p>
                    {t(locale, "around")} {result.answer.yearLabel}
                  </p>
                  {result.answer.description && (
                    <p className="reveal__desc">{result.answer.description}</p>
                  )}
                  <a
                    className="museum-link"
                    href={result.answer.museumUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t(locale, "museumLink")}
                  </a>
                </div>
              </div>
            )}

            <div className="actions-inline">
              {phase === "playing" && (
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-cta"
                  disabled={!canGuess || submitting}
                  onClick={submitGuess}
                >
                  {t(locale, "guess")}
                </button>
              )}
              {phase === "revealed" && result && (
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-cta"
                  onClick={gameFinished ? openResults : loadNextArtifact}
                >
                  {gameFinished ? t(locale, "seeResults") : t(locale, "next")}
                </button>
              )}
            </div>
          </section>
        </main>
      )}

      {showStickyAction && (
        <div className="sticky-actions" role="region" aria-label="Actions">
          {phase === "playing" && (
            <button
              type="button"
              className="btn btn-primary btn-block btn-cta"
              disabled={!canGuess || submitting}
              onClick={submitGuess}
            >
              {t(locale, "guess")}
            </button>
          )}
          {phase === "revealed" && result && (
            <button
              type="button"
              className="btn btn-primary btn-block btn-cta"
              onClick={gameFinished ? openResults : loadNextArtifact}
            >
              {gameFinished ? t(locale, "seeResults") : t(locale, "next")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
