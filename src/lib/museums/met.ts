import {
  CLASSIC_MODE,
  matchesMode,
  searchQueriesForMode,
  type GameMode,
} from "../game-modes";
import {
  centuryHintFromYear,
  continentHintFromRegion,
  materialHintFromMedium,
} from "../hints";
import { resolvePlace, eraHintFromYear } from "../places";
import type { ArtifactAnswer } from "../types";

const MET = "https://collectionapi.metmuseum.org/public/collection/v1";
const MET_SEARCH = "https://collectionapi.metmuseum.org/public/collection/v1.1/search";

type MetObject = {
  objectID: number;
  title?: string;
  medium?: string;
  objectURL?: string;
  primaryImage?: string;
  primaryImageSmall?: string;
  additionalImages?: string[];
  objectBeginDate?: number;
  objectEndDate?: number;
  culture?: string;
  period?: string;
  dynasty?: string;
  reign?: string;
  geographyType?: string;
  city?: string;
  state?: string;
  county?: string;
  country?: string;
  region?: string;
  subregion?: string;
  locale?: string;
  locus?: string;
  excavation?: string;
  river?: string;
  department?: string;
  artistDisplayName?: string;
  objectName?: string;
  classification?: string;
  isPublicDomain?: boolean;
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Artefactum/1.0 (personal game)",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Met ${res.status}`);
  return res.json() as Promise<T>;
}

function collectMetImages(obj: MetObject): string[] {
  const urls: string[] = [];
  const push = (u?: string) => {
    if (u && !urls.includes(u)) urls.push(u);
  };
  push(obj.primaryImage || obj.primaryImageSmall);
  for (const extra of obj.additionalImages || []) push(extra);
  return urls;
}

function yearFromMet(obj: MetObject): { year: number; label: string } | null {
  const begin = obj.objectBeginDate;
  const end = obj.objectEndDate;
  if (begin == null && end == null) return null;
  if (begin != null && end != null && begin !== 0 && end !== 0) {
    const year = Math.round((begin + end) / 2);
    const label =
      begin === end
        ? formatYear(begin)
        : `${formatYear(begin)} – ${formatYear(end)}`;
    return { year, label };
  }
  const y = begin ?? end;
  if (y == null || y === 0) return null;
  return { year: y, label: formatYear(y) };
}

function formatYear(y: number): string {
  if (y < 0) return `${Math.abs(y)} BCE`;
  return `${y} CE`;
}

function placeParts(obj: MetObject): string[] {
  return [
    obj.culture,
    obj.period,
    obj.dynasty,
    obj.city,
    obj.state,
    obj.county,
    obj.country,
    obj.region,
    obj.subregion,
    obj.locale,
    obj.geographyType,
  ].filter((x): x is string => Boolean(x && x.trim()));
}

export type MetPick = {
  public: {
    source: "met";
    title: string;
    medium: string | null;
    imageUrls: string[];
    museumName: string;
  };
  answer: ArtifactAnswer;
};

export async function fetchMetCatalogTotal(): Promise<number> {
  const probe = await fetchJson<{ total: number }>(
    `${MET_SEARCH}?hasImages=true&isPublicDomain=true&limit=1&offset=0`,
  );
  return probe.total || 0;
}

function buildMetSearchUrl(query: string, limit: number, offset: number): string {
  // Prefer geoLocation for place-ish queries; fall back to q when query has object-type words.
  const params = new URLSearchParams({
    hasImages: "true",
    isPublicDomain: "true",
    limit: String(limit),
    offset: String(offset),
  });
  const parts = query.trim().split(/\s+/);
  if (parts.length === 1) {
    params.set("geoLocation", query);
  } else {
    params.set("geoLocation", parts[0]!);
    params.set("q", parts.slice(1).join(" "));
  }
  return `${MET_SEARCH}?${params.toString()}`;
}

export async function fetchMetArtifact(
  attempts = 12,
  mode?: GameMode,
): Promise<MetPick | null> {
  const queries = searchQueriesForMode(mode ?? CLASSIC_MODE);
  const query = queries[Math.floor(Math.random() * queries.length)]!;

  const probe = await fetchJson<{ total: number; objectIDs: number[] | null }>(
    buildMetSearchUrl(query, 1, 0),
  );

  const total = Math.min(probe.total || 0, 9900);
  if (total < 1) return null;

  const offset = Math.floor(Math.random() * Math.max(1, total - 50));
  const search = await fetchJson<{ total: number; objectIDs: number[] | null }>(
    buildMetSearchUrl(query, 50, offset),
  );

  const ids = search.objectIDs;
  if (!ids?.length) return null;

  const activeMode = mode;

  for (let i = 0; i < attempts; i++) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    try {
      const obj = await fetchJson<MetObject>(`${MET}/objects/${id}`);
      const imageUrls = collectMetImages(obj);
      if (!imageUrls.length || !obj.isPublicDomain) continue;

      const years = yearFromMet(obj);
      if (!years) continue;

      const place = resolvePlace(placeParts(obj));
      if (!place) continue;

      if (
        activeMode &&
        !matchesMode(activeMode, {
          year: years.year,
          placeRegion: place.region,
          placeLabel: place.label,
          cultureText: obj.culture,
          medium: obj.medium,
          classification: obj.classification,
          objectName: obj.objectName,
          department: obj.department,
          title: obj.title,
        })
      ) {
        continue;
      }

      const title = (obj.title || obj.objectName || "Untitled").trim();
      if (title.length < 2) continue;

      const description = [obj.culture, obj.period, obj.medium, obj.classification]
        .filter(Boolean)
        .join(" · ");

      return {
        public: {
          source: "met",
          title,
          medium: obj.medium || null,
          imageUrls,
          museumName: "The Metropolitan Museum of Art",
        },
        answer: {
          lat: place.lat,
          lng: place.lng,
          year: years.year,
          yearLabel: years.label,
          placeLabel: place.label,
          description: description || null,
          museumUrl:
            obj.objectURL ||
            `https://www.metmuseum.org/art/collection/search/${obj.objectID}`,
          culture: obj.culture || null,
          continentHint: continentHintFromRegion(place.region),
          centuryHint: centuryHintFromYear(years.year),
          materialHint: materialHintFromMedium(obj.medium),
          regionHint: place.region,
          eraHint: eraHintFromYear(years.year),
        },
      };
    } catch {
      continue;
    }
  }
  return null;
}
