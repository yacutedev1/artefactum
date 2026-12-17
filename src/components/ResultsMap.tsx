"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatCount, t, type Locale } from "@/lib/i18n";
import type { PublicRoundStat } from "@/lib/types";

const guessIcon = L.divIcon({
  className: "artefactum-pin",
  html: `<span class="artefactum-pin__hit"><span class="artefactum-pin__dot"></span></span>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

const answerIcon = L.divIcon({
  className: "artefactum-pin artefactum-pin--answer",
  html: `<span class="artefactum-pin__hit"><span class="artefactum-pin__dot"></span></span>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

function formatYear(y: number, locale: Locale): string {
  if (y < 0) {
    return locale === "ru" ? `${Math.abs(y)} до н.э.` : `${Math.abs(y)} BCE`;
  }
  return locale === "ru" ? `${y} н.э.` : `${y} CE`;
}

function FitRound({
  guess,
  answer,
}: {
  guess: { lat: number; lng: number } | null;
  answer: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (guess && answer) {
      const bounds = L.latLngBounds(
        [guess.lat, guess.lng],
        [answer.lat, answer.lng],
      );
      map.fitBounds(bounds.pad(0.4), { animate: true, maxZoom: 5 });
      return;
    }
    if (guess) {
      map.setView([guess.lat, guess.lng], 3, { animate: true });
      return;
    }
    if (answer) {
      map.setView([answer.lat, answer.lng], 3, { animate: true });
    }
  }, [guess, answer, map]);
  return null;
}

type Props = {
  locale: Locale;
  rounds: PublicRoundStat[];
  initialRound?: number;
};

export default function ResultsMap({ locale, rounds, initialRound }: Props) {
  const playable = useMemo(
    () => rounds.filter((r) => r.roundNumber > 0).sort((a, b) => a.roundNumber - b.roundNumber),
    [rounds],
  );
  const [index, setIndex] = useState(() => {
    if (!playable.length) return 0;
    if (initialRound != null) {
      const i = playable.findIndex((r) => r.roundNumber === initialRound);
      return i >= 0 ? i : 0;
    }
    return 0;
  });

  useEffect(() => {
    if (index >= playable.length) setIndex(Math.max(0, playable.length - 1));
  }, [index, playable.length]);

  if (playable.length === 0) {
    return <p className="results-map__empty">{t(locale, "mapNoRounds")}</p>;
  }

  const round = playable[Math.min(index, playable.length - 1)]!;
  const guess =
    round.guessLat != null && round.guessLng != null
      ? { lat: round.guessLat, lng: round.guessLng }
      : null;
  const answer =
    round.answerLat != null && round.answerLng != null
      ? { lat: round.answerLat, lng: round.answerLng }
      : null;
  const hasMap = Boolean(guess || answer);
  const yearLabel =
    round.answerYearLabel ||
    (round.answerYear != null ? formatYear(round.answerYear, locale) : null);
  const guessYearLabel =
    round.guessYear != null ? formatYear(round.guessYear, locale) : null;

  return (
    <div className="results-map">
      <div className="results-map__toolbar">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={index <= 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          {t(locale, "mapPrev")}
        </button>
        <p className="results-map__round-label">
          {t(locale, "mapRound", {
            i: round.roundNumber,
            n: playable.length,
          })}
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={index >= playable.length - 1}
          onClick={() => setIndex((i) => Math.min(playable.length - 1, i + 1))}
        >
          {t(locale, "mapNext")}
        </button>
      </div>

      <div className="results-map__chips" role="tablist" aria-label={t(locale, "mapBrowse")}>
        {playable.map((r, i) => (
          <button
            key={r.roundNumber}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={`results-map__chip ${i === index ? "is-active" : ""}`}
            onClick={() => setIndex(i)}
          >
            {r.roundNumber}
          </button>
        ))}
      </div>

      <div className="results-map__canvas">
        {hasMap ? (
          <MapContainer
            key={`round-map-${round.roundNumber}`}
            center={[20, 10]}
            zoom={2}
            minZoom={1}
            maxZoom={10}
            scrollWheelZoom
            touchZoom
            dragging
            zoomControl
            className="guess-map results-map__leaflet"
            worldCopyJump
            tapTolerance={28}
          >
            <TileLayer
              attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
            />
            {guess && <Marker position={[guess.lat, guess.lng]} icon={guessIcon} />}
            {answer && (
              <>
                <Marker position={[answer.lat, answer.lng]} icon={answerIcon} />
                <CircleMarker
                  center={[answer.lat, answer.lng]}
                  radius={10}
                  pathOptions={{
                    color: "#e8c07a",
                    fillColor: "#e8c07a",
                    fillOpacity: 0.25,
                  }}
                />
              </>
            )}
            {guess && answer && (
              <Polyline
                positions={[
                  [guess.lat, guess.lng],
                  [answer.lat, answer.lng],
                ]}
                pathOptions={{
                  color: "#e8c07a",
                  weight: 2,
                  opacity: 0.75,
                  dashArray: "6 8",
                }}
              />
            )}
            <FitRound guess={guess} answer={answer} />
          </MapContainer>
        ) : (
          <p className="results-map__empty">{t(locale, "mapNoCoords")}</p>
        )}
      </div>

      <div className="results-map__legend" aria-hidden>
        <span className="results-map__swatch results-map__swatch--guess">
          {t(locale, "mapGuess")}
        </span>
        <span className="results-map__swatch results-map__swatch--answer">
          {t(locale, "mapAnswer")}
        </span>
      </div>

      <div className="results-map__detail">
        <p className="results-map__title">
          {round.artifactTitle || t(locale, "mapUntitled")}
        </p>
        <p className="results-map__score">
          {t(locale, "score")}: {formatCount(round.totalScore, locale)}
          {" · "}
          {t(locale, "geo")}: {formatCount(round.geoScore, locale)}
          {" · "}
          {t(locale, "time")}: {formatCount(round.timeScore, locale)}
        </p>
        <p className="results-map__meta">
          {t(locale, "distance")}: {formatCount(round.distanceKm, locale)}{" "}
          {t(locale, "km")}
          {" · "}
          {t(locale, "yearOff")}: {formatCount(round.yearDelta, locale)}
        </p>
        {(guessYearLabel || yearLabel) && (
          <p className="results-map__years">
            {guessYearLabel && (
              <span>
                {t(locale, "mapYourYear")}: {guessYearLabel}
              </span>
            )}
            {guessYearLabel && yearLabel ? " · " : null}
            {yearLabel && (
              <span>
                {t(locale, "mapCorrectYear")}: {yearLabel}
              </span>
            )}
          </p>
        )}
        {round.answerPlaceLabel && (
          <p className="results-map__place">
            {t(locale, "madeIn")} {round.answerPlaceLabel}
          </p>
        )}
      </div>
    </div>
  );
}
