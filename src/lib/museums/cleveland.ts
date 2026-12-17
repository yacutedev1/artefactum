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

const CMA = "https://openaccess-api.clevelandart.org/api/artworks";

type CmaImageSet = {
  web?: { url?: string };
  print?: { url?: string };
  full?: { url?: string };
};

type ClevelandArtwork = {
  id: number;
  accession_number?: string;
  title?: string;
  tombstone?: string;
  url?: string;
  creation_date?: string;
  creation_date_earliest?: number | null;
  creation_date_latest?: number | null;
  culture?: string[];
  technique?: string;
  type?: string;
  department?: string;
  description?: string;
  did_you_know?: string;
  images?: CmaImageSet | null;
  alternate_images?: CmaImageSet[] | null;
  fun_fact?: string;
};

type ClevelandResponse = {
  info?: { total: number };
  data: ClevelandArtwork[];
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Artefactum/1.0 (personal game)",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Cleveland ${res.status}`);
  return res.json() as Promise<T>;
}

function bestFromSet(set?: CmaImageSet | null): string | null {
  if (!set) return null;
  return set.print?.url || set.web?.url || null;
}

function collectClevelandImages(art: ClevelandArtwork): string[] {
  const urls: string[] = [];
  const push = (u: string | null) => {
    if (u && !urls.includes(u)) urls.push(u);
  };
  push(bestFromSet(art.images));
  for (const alt of art.alternate_images || []) {
    push(bestFromSet(alt));
  }
  return urls;
}

function formatYear(y: number): string {
  if (y < 0) return `${Math.abs(y)} BCE`;
  return `${y} CE`;
}

function yearsFromCma(art: ClevelandArtwork): { year: number; label: string } | null {
  const begin = art.creation_date_earliest;
  const end = art.creation_date_latest;
  if (begin != null && end != null) {
    const year = Math.round((begin + end) / 2);
    const label =
      begin === end
        ? formatYear(begin)
        : `${formatYear(begin)} – ${formatYear(end)}`;
    return { year, label };
  }
  if (begin != null) return { year: begin, label: formatYear(begin) };
  if (end != null) return { year: end, label: formatYear(end) };

  const text = art.creation_date || "";
  const bce = text.match(/(\d{1,4})\s*(B\.?C\.?E?\.?|BC)/i);
  if (bce) return { year: -parseInt(bce[1], 10), label: text };
  const ce = text.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
  if (ce) return { year: parseInt(ce[1], 10), label: text };
  return null;
}

export type ClevelandPick = {
  public: {
    source: "cleveland";
    title: string;
    medium: string | null;
    imageUrls: string[];
    museumName: string;
  };
  answer: ArtifactAnswer;
};

export async function fetchClevelandCatalogTotal(): Promise<number> {
  const probe = await fetchJson<ClevelandResponse>(
    `${CMA}/?has_image=1&limit=1&skip=0`,
  );
  return probe.info?.total ?? 0;
}

export async function fetchClevelandArtifact(
  attempts = 10,
  mode?: GameMode,
): Promise<ClevelandPick | null> {
  const queries = searchQueriesForMode(mode ?? CLASSIC_MODE);
  const q = queries[Math.floor(Math.random() * queries.length)]!;
  const probe = await fetchJson<ClevelandResponse>(
    `${CMA}/?has_image=1&limit=1&skip=0&q=${encodeURIComponent(q)}`,
  );
  const total = Math.min(probe.info?.total ?? 1000, 5000);

  for (let i = 0; i < attempts; i++) {
    const skip = Math.floor(Math.random() * Math.max(1, total - 1));
    try {
      const page = await fetchJson<ClevelandResponse>(
        `${CMA}/?has_image=1&limit=1&skip=${skip}&q=${encodeURIComponent(q)}`,
      );
      const art = page.data?.[0];
      if (!art) continue;

      const imageUrls = collectClevelandImages(art);
      if (!imageUrls.length) continue;

      const years = yearsFromCma(art);
      if (!years) continue;

      const cultureBits = art.culture ?? [];
      const place = resolvePlace([
        ...cultureBits,
        art.tombstone,
        art.title,
        art.department,
      ]);
      if (!place) continue;

      if (
        mode &&
        !matchesMode(mode, {
          year: years.year,
          placeRegion: place.region,
          placeLabel: place.label,
          cultureText: cultureBits.join(" "),
          medium: art.technique,
          type: art.type,
          technique: art.technique,
          department: art.department,
          title: art.title,
        })
      ) {
        continue;
      }

      const title = (art.title || "Untitled").trim();
      if (title.length < 2) continue;

      const description =
        art.description ||
        [cultureBits.join(", "), art.technique, art.type].filter(Boolean).join(" · ") ||
        null;

      return {
        public: {
          source: "cleveland",
          title,
          medium: art.technique || art.type || null,
          imageUrls,
          museumName: "The Cleveland Museum of Art",
        },
        answer: {
          lat: place.lat,
          lng: place.lng,
          year: years.year,
          yearLabel: years.label || formatYear(years.year),
          placeLabel: place.label,
          description,
          museumUrl:
            art.url ||
            `https://www.clevelandart.org/art/${art.accession_number || art.id}`,
          culture: cultureBits[0] || null,
          continentHint: continentHintFromRegion(place.region),
          centuryHint: centuryHintFromYear(years.year),
          materialHint: materialHintFromMedium(art.technique || art.type),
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
