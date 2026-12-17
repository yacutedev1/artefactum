import { randomUUID } from "crypto";
import { encodeAnswer } from "../token";
import type { ArtifactRound } from "../types";
import { fetchClevelandArtifact } from "./cleveland";
import { fetchMetArtifact } from "./met";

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
      return {
        roundId: randomUUID(),
        source: pick.public.source,
        title: pick.public.title,
        medium: pick.public.medium,
        imageUrl: `/api/image?src=${encodeURIComponent(pick.public.imageUrl)}`,
        museumName: pick.public.museumName,
        regionHint: pick.answer.regionHint,
        eraHint: pick.answer.eraHint,
        token: encodeAnswer(pick.answer),
      };
    } catch (e) {
      errors.push(`${source}: ${e instanceof Error ? e.message : "fail"}`);
    }
  }

  // Second pass: try each again harder
  for (const source of order) {
    try {
      const pick =
        source === "met"
          ? await fetchMetArtifact(20)
          : await fetchClevelandArtifact(16);
      if (!pick) continue;
      return {
        roundId: randomUUID(),
        source: pick.public.source,
        title: pick.public.title,
        medium: pick.public.medium,
        imageUrl: `/api/image?src=${encodeURIComponent(pick.public.imageUrl)}`,
        museumName: pick.public.museumName,
        regionHint: pick.answer.regionHint,
        eraHint: pick.answer.eraHint,
        token: encodeAnswer(pick.answer),
      };
    } catch {
      /* continue */
    }
  }

  throw new Error(`No artifact available (${errors.join("; ") || "unknown"})`);
}
