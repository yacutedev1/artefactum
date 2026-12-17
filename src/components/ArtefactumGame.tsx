"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import AccountView from "./AccountView";
import ArtifactGallery from "./ArtifactGallery";
import AuthPanel from "./AuthPanel";
import DuelPanel from "./DuelPanel";
import GameResults from "./GameResults";
import LanguageToggle from "./LanguageToggle";
import Leaderboard, { type LeaderboardScope } from "./Leaderboard";
import ModePicker, { type Experience } from "./ModePicker";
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
  DailyLeaderboardEntry,
  DuelStatus,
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
  | "review"
  | "daily";

const GUEST_DAILY_KEY = "artefactum-daily-guest";
const DUEL_GAME_PREFIX = "artefactum-duel-game:";

function duelGameStorageKey(code: string) {
  return `${DUEL_GAME_PREFIX}${code.toLowerCase()}`;
}

function readDuelGameId(code: string): string | null {
  try {
    return localStorage.getItem(duelGameStorageKey(code));
  } catch {
    return null;
  }
}

function writeDuelGameId(code: string, gameId: string) {
  try {
    localStorage.setItem(duelGameStorageKey(code), gameId);
  } catch {
    /* ignore */
  }
}

function formatYear(y: number, locale: Locale): string {
  if (y < 0) {
    return locale === "ru" ? `${Math.abs(y)} до н.э.` : `${Math.abs(y)} BCE`;
  }
  return locale === "ru" ? `${y} н.э.` : `${y} CE`;
}

function museumLabel(source: ArtifactRound["source"], locale: Locale): string {
  return source === "met" ? t(locale, "fromMet") : t(locale, "fromCleveland");
}

function guestDailyKey(): string {
  try {
    let k = localStorage.getItem(GUEST_DAILY_KEY);
    if (!k) {
      k = `g_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(GUEST_DAILY_KEY, k);
    }
    return k;
  } catch {
    return `g_${Date.now()}`;
  }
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
  const [leaderboardScope, setLeaderboardScope] =
    useState<LeaderboardScope>("all");
  const [seasonLabel, setSeasonLabel] = useState<string | null>(null);
  const [loadingGameId, setLoadingGameId] = useState<string | null>(null);
  const [mode, setMode] = useState<GameMode>(CLASSIC_MODE);
  const [duelStatus, setDuelStatus] = useState<DuelStatus | null>(null);
  const [duelShareUrl, setDuelShareUrl] = useState<string | null>(null);
  const [duelCopied, setDuelCopied] = useState(false);
  const [dailyBoard, setDailyBoard] = useState<DailyLeaderboardEntry[]>([]);
  const [dailyDayKey, setDailyDayKey] = useState<string | null>(null);
  const [dailyAlready, setDailyAlready] = useState(false);
  const [isDailyPlay, setIsDailyPlay] = useState(false);
  const [experience, setExperience] = useState<Experience>("classic");
  const [duelCode, setDuelCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) as Locale | null;
      if (saved === "ru" || saved === "en") setLocale(saved);
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
      if (savedMode) {
        const normalized = normalizeMode(JSON.parse(savedMode));
        setMode(normalized);
        setExperience(normalized.photoOnly ? "photo" : "classic");
      }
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

  const changeExperience = useCallback(
    (exp: Experience) => {
      setExperience(exp);
      if (exp === "photo") changeMode({ ...mode, photoOnly: true });
      if (exp === "classic") changeMode({ ...mode, photoOnly: false });
    },
    [changeMode, mode],
  );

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

  const loadDailyPreview = useCallback(async () => {
    try {
      const res = await fetch("/api/daily", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setDailyDayKey((data.dayKey as string) ?? null);
      setDailyBoard((data.leaderboard as DailyLeaderboardEntry[]) ?? []);
      setDailyAlready(Boolean(data.alreadyPlayed));
    } catch {
      /* ignore */
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      if (leaderboardScope === "daily") {
        await loadDailyPreview();
        return;
      }
      let qs = "";
      if (leaderboardScope === "mode") {
        qs = `?scope=mode&modeKey=${encodeURIComponent(modeKey(mode))}`;
      } else if (leaderboardScope === "season" || leaderboardScope === "month") {
        qs = `?scope=${leaderboardScope}`;
      }
      const res = await fetch(`/api/leaderboard${qs}`, { cache: "no-store" });
      if (!res.ok) {
        setLeaderboard([]);
        return;
      }
      const data = await res.json();
      setLeaderboard((data.entries as LeaderboardEntry[]) ?? []);
      setSeasonLabel(
        typeof data.label === "string" ? `${data.label} · UTC` : null,
      );
    } catch {
      setLeaderboard([]);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [leaderboardScope, mode, loadDailyPreview]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    void loadDailyPreview();
  }, [loadDailyPreview]);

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

  const refreshDuelStatus = useCallback(
    async (code: string, gameId: string) => {
      try {
        const res = await fetch(
          `/api/duels/status?code=${encodeURIComponent(code)}&gameId=${encodeURIComponent(gameId)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as DuelStatus;
        setDuelStatus(data);
      } catch {
        /* ignore */
      }
    },
    [],
  );

  const startNewGame = useCallback(async () => {
    setLoading(true);
    setError(null);
    setGameFinished(false);
    setRoundScores([]);
    setIsDailyPlay(false);
    setDuelStatus(null);
    setDuelShareUrl(null);
    setDuelCode(null);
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

  const startDuel = useCallback(async () => {
    setLoading(true);
    setError(null);
    setGameFinished(false);
    setRoundScores([]);
    setIsDailyPlay(false);
    resetRoundState();
    try {
      const res = await fetch("/api/duels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "duel failed");
      const nextGame = data.game as PublicGameStat;
      const code = String(data.code || "");
      setGame(nextGame);
      setArtifact(data.artifact as ArtifactRound);
      setDuelCode(code || null);
      const share =
        typeof window !== "undefined"
          ? `${window.location.origin}${data.sharePath}`
          : String(data.sharePath);
      setDuelShareUrl(share);
      if (code) writeDuelGameId(code, nextGame.id);
      setPhase("playing");
      persistGuestSnapshot(nextGame, []);
      if (code) {
        void refreshDuelStatus(code, nextGame.id);
        try {
          window.history.replaceState({}, "", `/?duel=${code}`);
        } catch {
          /* ignore */
        }
      }
    } catch {
      setError(t(locale, "error"));
      setPhase("landing");
    } finally {
      setLoading(false);
    }
  }, [locale, mode, persistGuestSnapshot, refreshDuelStatus]);

  const joinDuel = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      setLoading(true);
      setError(null);
      setGameFinished(false);
      setRoundScores([]);
      setIsDailyPlay(false);
      resetRoundState();
      try {
        const existingGameId = readDuelGameId(code);
        const res = await fetch("/api/duels/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            gameId: existingGameId || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.code || "join failed");
        const nextGame = data.game as PublicGameStat;
        setGame(nextGame);
        setArtifact(data.artifact as ArtifactRound);
        setDuelStatus((data.status as DuelStatus) ?? null);
        setDuelCode(String(data.code || code));
        setDuelShareUrl(
          typeof window !== "undefined"
            ? `${window.location.origin}/?duel=${data.code || code}`
            : `/?duel=${data.code || code}`,
        );
        writeDuelGameId(String(data.code || code), nextGame.id);
        setPhase("playing");
        persistGuestSnapshot(nextGame, []);
        try {
          window.history.replaceState(
            {},
            "",
            `/?duel=${data.code || code}`,
          );
        } catch {
          /* ignore */
        }
      } catch {
        setError(t(locale, "error"));
        setPhase("landing");
      } finally {
        setLoading(false);
      }
    },
    [locale, persistGuestSnapshot],
  );

  useEffect(() => {
    if (!authReady) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("duel");
      if (code) {
        setExperience("duel");
        void joinDuel(code);
      }
    } catch {
      /* ignore */
    }
    // Only on boot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady]);

  useEffect(() => {
    if (!duelCode || !game?.id) return;
    if (phase !== "playing" && phase !== "revealed" && phase !== "results") {
      return;
    }
    const tick = () => void refreshDuelStatus(duelCode, game.id);
    tick();
    const id = window.setInterval(tick, 4000);
    return () => window.clearInterval(id);
  }, [duelCode, game?.id, phase, refreshDuelStatus]);

  const startDaily = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsDailyPlay(true);
    setDuelStatus(null);
    setDuelShareUrl(null);
    setDuelCode(null);
    setGame(null);
    setRoundScores([]);
    setGameFinished(false);
    resetRoundState();
    try {
      const res = await fetch("/api/daily", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "daily failed");
      setDailyDayKey(data.dayKey as string);
      setDailyBoard((data.leaderboard as DailyLeaderboardEntry[]) ?? []);
      setDailyAlready(Boolean(data.alreadyPlayed));
      setArtifact(data.artifact as ArtifactRound);
      setPhase("daily");
      if (data.alreadyPlayed) {
        setPhase("landing");
      }
    } catch {
      setError(t(locale, "error"));
      setPhase("landing");
      setIsDailyPlay(false);
    } finally {
      setLoading(false);
    }
  }, [locale]);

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
      if (game.duelId && duelStatus?.code) {
        void refreshDuelStatus(duelStatus.code, game.id);
      }
    } catch {
      setError(t(locale, "error"));
      setPhase("playing");
    } finally {
      setLoading(false);
    }
  }, [game, gameFinished, locale, duelStatus, refreshDuelStatus]);

  const revealHint = useCallback(
    (id: HintId) => {
      if (!artifact || hintsUsed.includes(id) || (phase !== "playing" && phase !== "daily"))
        return;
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

  const activeScoring = game?.mode?.scoring ?? mode.scoring;
  const needPlace = isDailyPlay ? true : activeScoring !== "time";
  const needTime = isDailyPlay ? true : activeScoring !== "place";
  const photoOnly = isDailyPlay
    ? true
    : Boolean(game?.mode?.photoOnly ?? mode.photoOnly);

  const submitGuess = useCallback(async () => {
    if (!artifact || submitting) return;
    if (needPlace && !guess) return;

    if (isDailyPlay) {
      setSubmitting(true);
      try {
        const res = await fetch("/api/daily/guess", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: artifact.token,
            lat: guess!.lat,
            lng: guess!.lng,
            year,
            hintsUsed,
            guestKey: user ? undefined : guestDailyKey(),
            displayName: user?.displayName || user?.email?.split("@")[0],
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(t(locale, "roundError"));
          return;
        }
        setResult(data as ScoreResult);
        setDailyBoard((data.leaderboard as DailyLeaderboardEntry[]) ?? []);
        setDailyAlready(true);
        setPhase("revealed");
        setGameFinished(true);
        if (data.streak && user) {
          setUser({
            ...user,
            streakCurrent: data.streak.current,
            streakBest: data.streak.best,
          });
        }
      } catch {
        setError(t(locale, "roundError"));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!game) return;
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
      if (scored.game.duelId && duelStatus?.code) {
        void refreshDuelStatus(duelStatus.code, scored.game.id);
      } else if (scored.game.duelId && duelShareUrl) {
        const code = new URL(duelShareUrl, "https://x").searchParams.get("duel");
        if (code) void refreshDuelStatus(code, scored.game.id);
      }
      if (scored.finished) {
        void loadLeaderboard();
        if (user) void loadHistory();
        if (scored.streak && user) {
          setUser({
            ...user,
            streakCurrent: scored.streak.current,
            streakBest: scored.streak.best,
          });
        }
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
    isDailyPlay,
    duelStatus,
    duelShareUrl,
    refreshDuelStatus,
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
    (phase === "playing" || phase === "daily") &&
    !loading &&
    (!needPlace || Boolean(guess));

  const scoreTone = useMemo(() => {
    if (!result) return "";
    const maxLike = activeScoring === "both" || isDailyPlay ? 8500 : 4000;
    const closeLike = activeScoring === "both" || isDailyPlay ? 5000 : 2500;
    if (result.total >= maxLike) return "perfect";
    if (result.total >= closeLike) return "close";
    return "far";
  }, [result, activeScoring, isDailyPlay]);

  const showStickyAction =
    phase === "playing" ||
    phase === "daily" ||
    (phase === "revealed" && Boolean(result));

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
    setIsDailyPlay(false);
    setDuelStatus(null);
    setDuelShareUrl(null);
    setDuelCode(null);
    resetRoundState();
    void loadLeaderboard();
    void loadDailyPreview();
    try {
      window.history.replaceState({}, "", "/");
    } catch {
      /* ignore */
    }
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

  const copyDuel = async () => {
    if (!duelShareUrl) return;
    try {
      await navigator.clipboard.writeText(duelShareUrl);
      setDuelCopied(true);
      window.setTimeout(() => setDuelCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const hideMeta = photoOnly && (phase === "playing" || phase === "daily");
  const playPhase = phase === "playing" || phase === "daily" || phase === "revealed";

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
          {playPhase && game && (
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
          {isDailyPlay && dailyDayKey && (
            <p className="session-meta">
              {t(locale, "dailyTitle")} · {dailyDayKey} UTC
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
              {typeof user.streakCurrent === "number" &&
                user.streakCurrent > 0 && (
                  <>
                    {" · "}
                    {t(locale, "streakLine", {
                      n: user.streakCurrent,
                      best: user.streakBest ?? user.streakCurrent,
                    })}
                  </>
                )}
            </p>
          ) : (
            <p className="guest-note">{t(locale, "guestNote")}</p>
          )}
          {dailyAlready && (
            <p className="guest-note">{t(locale, "dailyPlayed")}</p>
          )}
          {error && <p className="status-line">{error}</p>}
          <ModePicker
            locale={locale}
            mode={mode}
            onChange={changeMode}
            experience={experience}
            onExperience={changeExperience}
            onDaily={startDaily}
            onDuelCreate={startDuel}
            onDuelJoin={joinDuel}
            busy={loading}
          />
          {(experience === "classic" || experience === "photo") && (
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
          )}
          {!user && authReady && (
            <div className="landing-auth">
              <AuthPanel locale={locale} user={user} onAuth={setUser} />
            </div>
          )}
          <Leaderboard
            locale={locale}
            entries={leaderboard}
            dailyEntries={dailyBoard}
            dailyDayKey={dailyDayKey}
            loading={leaderboardLoading}
            highlightUserId={user?.id}
            scope={leaderboardScope}
            onScopeChange={setLeaderboardScope}
            seasonLabel={seasonLabel}
            onPlayDaily={startDaily}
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
        <>
          {(duelShareUrl || duelStatus) && (
            <DuelPanel
              locale={locale}
              status={duelStatus}
              shareUrl={duelShareUrl}
              onCopy={copyDuel}
              copied={duelCopied}
            />
          )}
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
        </>
      )}

      {playPhase && (
        <main
          className={`play-surface ${showStickyAction ? "play-surface--sticky" : ""}`}
        >
          {(duelShareUrl || duelStatus) && (
            <DuelPanel
              locale={locale}
              status={duelStatus}
              shareUrl={duelShareUrl}
              onCopy={copyDuel}
              copied={duelCopied}
            />
          )}
          <section className="artifact-pane">
            {loading && <p className="status-line">{t(locale, "loading")}</p>}
            {error && !loading && (
              <div className="status-block">
                <p>{error}</p>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={
                    isDailyPlay
                      ? goHome
                      : gameFinished
                        ? openResults
                        : loadNextArtifact
                  }
                >
                  {t(locale, "retry")}
                </button>
              </div>
            )}
            {artifact && !loading && (
              <>
                <ArtifactGallery
                  images={artifact.imageUrls?.length ? artifact.imageUrls : []}
                  alt={hideMeta ? t(locale, "photoHidden") : artifact.title}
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
                  {hideMeta ? (
                    <p className="artifact-medium photo-hidden-note">
                      {t(locale, "photoHidden")}
                    </p>
                  ) : (
                    <>
                      <h2 className="artifact-title">{artifact.title}</h2>
                      {artifact.medium && (
                        <p className="artifact-medium">
                          {t(locale, "medium")}: {artifact.medium}
                        </p>
                      )}
                      <p className="artifact-source">
                        {museumLabel(artifact.source, locale)}
                      </p>
                    </>
                  )}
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
                    if (phase === "playing" || phase === "daily")
                      setGuess({ lat, lng });
                  }}
                  interactive={phase === "playing" || phase === "daily"}
                />
                {(phase === "playing" || phase === "daily") && !guess && (
                  <p className="map-hint">{t(locale, "dropPin")}</p>
                )}
              </div>
            ) : (
              (phase === "playing" || phase === "daily") && (
                <p className="mode-scoring-hint">{t(locale, "timeOnlyHint")}</p>
              )
            )}

            {needTime ? (
              <YearTimeline
                value={year}
                onChange={setYear}
                disabled={phase !== "playing" && phase !== "daily"}
                label={t(locale, "pickYear")}
                formatYear={(y) => formatYear(y, locale)}
              />
            ) : (
              (phase === "playing" || phase === "daily") && (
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

            {(phase === "playing" || phase === "daily") && artifact && (
              <div className="hints-row">
                <button
                  type="button"
                  className="btn btn-hint"
                  disabled={hintsUsed.includes("continent")}
                  onClick={() => revealHint("continent")}
                >
                  {t(locale, "hintContinent")}{" "}
                  <span>
                    {t(locale, "hintCost", { n: HINT_COST.continent })}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-hint"
                  disabled={hintsUsed.includes("century")}
                  onClick={() => revealHint("century")}
                >
                  {t(locale, "hintCentury")}{" "}
                  <span>{t(locale, "hintCost", { n: HINT_COST.century })}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-hint"
                  disabled={hintsUsed.includes("material")}
                  onClick={() => revealHint("material")}
                >
                  {t(locale, "hintMaterial")}{" "}
                  <span>
                    {t(locale, "hintCost", { n: HINT_COST.material })}
                  </span>
                </button>
              </div>
            )}

            {(phase === "playing" || phase === "daily") &&
              artifact &&
              hintsUsed.length > 0 && (
                <div className="hint-reveal">
                  {hintsUsed.includes("continent") && (
                    <p>
                      <strong>{t(locale, "continent")}:</strong>{" "}
                      {artifact.continentHint || artifact.regionHint}
                    </p>
                  )}
                  {hintsUsed.includes("century") && (
                    <p>
                      <strong>{t(locale, "century")}:</strong>{" "}
                      {artifact.centuryHint || artifact.eraHint}
                    </p>
                  )}
                  {hintsUsed.includes("material") && (
                    <p>
                      <strong>{t(locale, "material")}:</strong>{" "}
                      {artifact.materialHint || artifact.medium || "—"}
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
                  {artifact && (
                    <p className="reveal__title-back">{artifact.title}</p>
                  )}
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
                {isDailyPlay && dailyBoard.length > 0 && (
                  <div className="daily-board daily-board--inline">
                    <h3>{t(locale, "dailyBoard")}</h3>
                    <ol>
                      {dailyBoard.slice(0, 10).map((e) => (
                        <li key={`${e.rank}-${e.displayName}`}>
                          #{e.rank} {e.displayName} —{" "}
                          {formatCount(e.totalScore, locale)}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}

            <div className="actions-inline">
              {(phase === "playing" || phase === "daily") && (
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
                  onClick={
                    isDailyPlay
                      ? goHome
                      : gameFinished
                        ? openResults
                        : loadNextArtifact
                  }
                >
                  {isDailyPlay
                    ? t(locale, "backHome")
                    : gameFinished
                      ? t(locale, "seeResults")
                      : t(locale, "next")}
                </button>
              )}
            </div>
          </section>
        </main>
      )}

      {showStickyAction && (
        <div className="sticky-actions" role="region" aria-label="Actions">
          {(phase === "playing" || phase === "daily") && (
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
              onClick={
                isDailyPlay
                  ? goHome
                  : gameFinished
                    ? openResults
                    : loadNextArtifact
              }
            >
              {isDailyPlay
                ? t(locale, "backHome")
                : gameFinished
                  ? t(locale, "seeResults")
                  : t(locale, "next")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
