import {
  centuryHintFromYear,
  continentHintFromRegion,
  materialHintFromMedium,
} from "./hints";
import { eraHintFromYear } from "./places";
import type { ArtifactAnswer } from "./types";

/** Opaque round token (base64url JSON). Fine for private personal play. */
export function encodeAnswer(answer: ArtifactAnswer): string {
  return Buffer.from(JSON.stringify(answer), "utf8").toString("base64url");
}

export function decodeAnswer(token: string): ArtifactAnswer | null {
  try {
    const json = Buffer.from(token, "base64url").toString("utf8");
    const data = JSON.parse(json) as Partial<ArtifactAnswer>;
    if (
      typeof data.lat !== "number" ||
      typeof data.lng !== "number" ||
      typeof data.year !== "number" ||
      typeof data.museumUrl !== "string"
    ) {
      return null;
    }
    const regionHint = data.regionHint || "Unknown";
    const eraHint = data.eraHint || eraHintFromYear(data.year);
    return {
      lat: data.lat,
      lng: data.lng,
      year: data.year,
      yearLabel: data.yearLabel || String(data.year),
      placeLabel: data.placeLabel || "Unknown",
      description: data.description ?? null,
      museumUrl: data.museumUrl,
      culture: data.culture ?? null,
      regionHint,
      eraHint,
      continentHint:
        data.continentHint || continentHintFromRegion(regionHint),
      centuryHint: data.centuryHint || centuryHintFromYear(data.year),
      materialHint:
        data.materialHint || materialHintFromMedium(null),
    };
  } catch {
    return null;
  }
}
