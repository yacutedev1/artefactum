"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  CircleMarker,
  Polyline,
  useMapEvents,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
  className: "artefactum-pin",
  html: `<span class="artefactum-pin__dot"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const answerIcon = L.divIcon({
  className: "artefactum-pin artefactum-pin--answer",
  html: `<span class="artefactum-pin__dot"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function ClickHandler({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (!enabled) return;
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FitBounds({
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
      map.fitBounds(bounds.pad(0.35), { animate: true, maxZoom: 5 });
    }
  }, [guess, answer, map]);
  return null;
}

type Props = {
  guess: { lat: number; lng: number } | null;
  answer: { lat: number; lng: number } | null;
  onPick: (lat: number, lng: number) => void;
  interactive: boolean;
};

export default function GuessMap({ guess, answer, onPick, interactive }: Props) {
  return (
    <MapContainer
      center={[20, 10]}
      zoom={2}
      minZoom={1}
      maxZoom={10}
      scrollWheelZoom
      className="guess-map"
      worldCopyJump
    >
      <TileLayer
        attribution='Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
      />
      <ClickHandler enabled={interactive} onPick={onPick} />
      {guess && <Marker position={[guess.lat, guess.lng]} icon={pinIcon} />}
      {answer && (
        <>
          <Marker position={[answer.lat, answer.lng]} icon={answerIcon} />
          <CircleMarker
            center={[answer.lat, answer.lng]}
            radius={10}
            pathOptions={{ color: "#e8c07a", fillColor: "#e8c07a", fillOpacity: 0.25 }}
          />
        </>
      )}
      {guess && answer && (
        <Polyline
          positions={[
            [guess.lat, guess.lng],
            [answer.lat, answer.lng],
          ]}
          pathOptions={{ color: "#e8c07a", weight: 2, opacity: 0.7, dashArray: "6 8" }}
        />
      )}
      <FitBounds guess={guess} answer={answer} />
    </MapContainer>
  );
}
