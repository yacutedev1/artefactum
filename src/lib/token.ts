import type { ArtifactAnswer } from "./types";

/** Opaque round token (base64url JSON). Fine for private personal play. */
export function encodeAnswer(answer: ArtifactAnswer): string {
  return Buffer.from(JSON.stringify(answer), "utf8").toString("base64url");
}

export function decodeAnswer(token: string): ArtifactAnswer | null {
  try {
    const json = Buffer.from(token, "base64url").toString("utf8");
    const data = JSON.parse(json) as ArtifactAnswer;
    if (
      typeof data.lat !== "number" ||
      typeof data.lng !== "number" ||
      typeof data.year !== "number" ||
      typeof data.museumUrl !== "string"
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}
