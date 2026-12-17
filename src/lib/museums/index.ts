import { randomUUID } from "crypto";
import { CLASSIC_MODE, type GameMode } from "../game-modes";
import { encodeAnswer } from "../token";
import type { ArtifactAnswer, ArtifactRound, CatalogStats, MuseumSource } from "../types";
import {
  fetchClevelandArtifact,
  fetchClevelandCatalogTotal,
} from "./cleveland";
import { fetchMetArtifact, fetchMetCatalogTotal } from "./met";

type PickResult = {
  public: {
    source: MuseumSource;
    title: string;
    medium: string | null;
    imageUrls: string[];
    museumName: string;
  };
  answer: ArtifactAnswer;
};

function proxyUrls(urls: string[]): string[] {
  return urls.map((src) => `/api/image?src=${encodeURIComponent(src)}`);
}

function toRound(pick: PickResult): ArtifactRound {
  return {
    roundId: randomUUID(),
    source: pick.public.source,
    title: pick.public.title,
    medium: pick.public.medium,
    imageUrls: proxyUrls(pick.public.imageUrls),
    museumName: pick.public.museumName,
    continentHint: pick.answer.continentHint,
    centuryHint: pick.answer.centuryHint,
    materialHint: pick.answer.materialHint,
    regionHint: pick.answer.regionHint,
    eraHint: pick.answer.eraHint,
    token: encodeAnswer(pick.answer),
  };
}

/** Prefetch a fixed pack (duel / seeded challenges). */
export async function fetchArtifactPack(
  count: number,
  mode: GameMode = CLASSIC_MODE,
): Promise<ArtifactRound[]> {
  const n = Math.min(10, Math.max(5, count));
  const pack: ArtifactRound[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (pack.length < n && guard < n * 8) {
    guard += 1;
    const round = await fetchRandomArtifact(mode);
    const key = `${round.source}:${round.title}:${round.token.slice(0, 24)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pack.push(round);
  }
  if (pack.length < n) {
    throw new Error(`Could only collect ${pack.length}/${n} artifacts for pack`);
  }
  return pack;
}

function museumOrder(mode: GameMode): Array<"met" | "cleveland"> {
  if (mode.museum === "met") return ["met"];
  if (mode.museum === "cleveland") return ["cleveland"];
  return Math.random() < 0.5 ? ["met", "cleveland"] : ["cleveland", "met"];
}

export async function fetchRandomArtifact(
  mode: GameMode = CLASSIC_MODE,
): Promise<ArtifactRound> {
  const order = museumOrder(mode);
  const errors: string[] = [];

  for (const source of order) {
    try {
      const pick =
        source === "met"
          ? await fetchMetArtifact(14, mode)
          : await fetchClevelandArtifact(12, mode);
      if (!pick) {
        errors.push(`${source}: empty`);
        continue;
      }
      return toRound(pick);
    } catch (e) {
      errors.push(`${source}: ${e instanceof Error ? e.message : "fail"}`);
    }
  }

  for (const source of order) {
    try {
      const pick =
        source === "met"
          ? await fetchMetArtifact(24, mode)
          : await fetchClevelandArtifact(20, mode);
      if (!pick) continue;
      return toRound(pick);
    } catch {
      /* continue */
    }
  }

  throw new Error(`No artifact available (${errors.join("; ") || "unknown"})`);
}

export async function fetchCatalogStats(): Promise<CatalogStats> {
  const [met, cleveland] = await Promise.all([
    fetchMetCatalogTotal().catch(() => 0),
    fetchClevelandCatalogTotal().catch(() => 0),
  ]);
  return {
    met,
    cleveland,
    total: met + cleveland,
    unlimited: true,
  };
}
