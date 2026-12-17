"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import ArtifactGallery from "./ArtifactGallery";
import LanguageToggle from "./LanguageToggle";
import YearTimeline from "./YearTimeline";
import { formatCount, LANG_STORAGE_KEY, t, type Locale } from "@/lib/i18n";
import { HINT_COST } from "@/lib/scoring";
import type { ArtifactRound, CatalogStats, HintId, ScoreResult } from "@/lib/types";

const GuessMap = dynamic(() => import("./GuessMap"), {
  ssr: false,
  loading: () => <div className="guess-map guess-map--skeleton" />,
});

type Phase = "landing" | "playing" | "revealed";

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
  const [artifact, setArtifact] = useState<ArtifactRound | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guess, setGuess] = useState<{ lat: number; lng: number } | null>(null);
  const [year, setYear] = useState(500);
  const [hintsUsed, setHintsUsed] = useState<HintId[]>([]);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [sessionScore, setSessionScore] = useState(0);
  const [round, setRound] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [catalog, setCatalog] = useState<CatalogStats | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) as Locale | null;
      if (saved === "ru" || saved === "en") setLocale(saved);
    } catch {
      /* ignore */
    }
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

  const changeLocale = useCallback((next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const loadArtifact = useCallback(async () => {
    setLoading(true);
    setError(null);
    setArtifact(null);
    setGuess(null);
    setYear(500);
    setHintsUsed([]);
    setResult(null);
    try {
      const res = await fetch("/api/artifact", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setArtifact(data as ArtifactRound);
      setPhase("playing");
      setRound((r) => r + 1);
    } catch {
      setError(t(locale, "error"));
      setPhase("playing");
    } finally {
      setLoading(false);
    }
  }, [locale]);

  const revealHint = useCallback(
    (id: HintId) => {
      if (!artifact || hintsUsed.includes(id) || phase !== "playing") return;
      setHintsUsed((prev) => [...prev, id]);
    },
    [artifact, hintsUsed, phase],
  );

  const submitGuess = useCallback(async () => {
    if (!artifact || !guess || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: artifact.token,
          lat: guess.lat,
          lng: guess.lng,
          year,
          hintsUsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "score failed");
      const scored = data as ScoreResult;
      setResult(scored);
      setSessionScore((s) => s + scored.total);
      setPhase("revealed");
    } catch {
      setError(t(locale, "error"));
    } finally {
      setSubmitting(false);
    }
  }, [artifact, guess, year, hintsUsed, submitting, locale]);

  useEffect(() => {
    if (phase !== "revealed") return;
    const id = window.setTimeout(() => {
      document
        .querySelector(".reveal")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(id);
  }, [phase, result]);

  const canGuess = Boolean(guess) && phase === "playing" && !loading;

  const scoreTone = useMemo(() => {
    if (!result) return "";
    if (result.total >= 8500) return "perfect";
    if (result.total >= 5000) return "close";
    return "far";
  }, [result]);

  const showStickyAction =
    phase === "playing" || (phase === "revealed" && Boolean(result));

  return (
    <div className={`app-shell phase-${phase}`}>
      <div className="atmosphere" aria-hidden />
      <header className="topbar">
        <div className="brand-lockup">
          <p className="brand">{t(locale, "brand")}</p>
          {phase !== "landing" && (
            <p className="session-meta">
              {t(locale, "session")}:{" "}
              {sessionScore.toLocaleString(locale === "ru" ? "ru-RU" : "en-US")}
              {round > 0 ? ` · #${round}` : ""}
            </p>
          )}
        </div>
        <LanguageToggle locale={locale} onChange={changeLocale} />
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
          <p className="play-limit">{t(locale, "playLimit")}</p>
          <button
            type="button"
            className="btn btn-primary btn-cta"
            onClick={loadArtifact}
          >
            {t(locale, "play")}
          </button>
        </section>
      )}

      {phase !== "landing" && (
        <main className={`play-surface ${showStickyAction ? "play-surface--sticky" : ""}`}>
          <section className="artifact-pane">
            {loading && <p className="status-line">{t(locale, "loading")}</p>}
            {error && !loading && (
              <div className="status-block">
                <p>{error}</p>
                <button type="button" className="btn btn-ghost" onClick={loadArtifact}>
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
                  <p className="artifact-source">{museumLabel(artifact.source, locale)}</p>
                </div>
              </>
            )}
          </section>

          <section className="guess-pane">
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

            <YearTimeline
              value={year}
              onChange={setYear}
              disabled={phase !== "playing"}
              label={t(locale, "pickYear")}
              formatYear={(y) => formatYear(y, locale)}
            />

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
                  <p>
                    {t(locale, "geo")}: {result.geoScore} · {result.distanceKm}{" "}
                    {t(locale, "km")}
                  </p>
                  <p>
                    {t(locale, "time")}: {result.timeScore} · {t(locale, "yearOff")}
                    : {result.yearDelta}
                  </p>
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
                  onClick={loadArtifact}
                >
                  {t(locale, "next")}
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
              onClick={loadArtifact}
            >
              {t(locale, "next")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
