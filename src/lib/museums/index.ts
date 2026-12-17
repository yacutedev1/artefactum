import { randomUUID } from "crypto";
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
    regionHint: pick.answer.regionHint,
    eraHint: pick.answer.eraHint,
    token: encodeAnswer(pick.answer),
  };
}

export async function fetchRandomArtifact(): Promise<ArtifactRound> {
  const order: Array<"met" | "cleveland"> =
    Math.random() < 0.5 ? ["met", "cleveland"] : ["cleveland", "met"];

  const errors: string[] = [];

  for (const source of order) {
    try {
      const pick =
        source === "met" ? await fetchMetArtifact() : await fetchClevelandArtifact();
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
          ? await fetchMetArtifact(20)
          : await fetchClevelandArtifact(16);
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
