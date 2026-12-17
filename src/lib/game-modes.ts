/** Playable game modes — Классика is the default (all filters "any", 10 rounds, both scores). */

export const DEFAULT_ROUNDS = 10;
export const EXPRESS_ROUNDS = 5;

export type MuseumFilter = "both" | "met" | "cleveland";
export type RegionFilter =
  | "any"
  | "asia"
  | "europe"
  | "africa"
  | "americas"
  | "west-asia"
  | "oceania";
export type CultureFilter =
  | "any"
  | "egypt"
  | "china"
  | "japan"
  | "greece"
  | "rome"
  | "india"
  | "mesoamerica"
  | "andes"
  | "persia"
  | "africa";
export type ScoringFilter = "both" | "place" | "time";
export type EraFilter = "any" | "ancient" | "medieval" | "modern";
export type ObjectTypeFilter =
  | "any"
  | "ceramics"
  | "painting"
  | "sculpture"
  | "textile"
  | "metalwork";
export type RoundsFilter = typeof DEFAULT_ROUNDS | typeof EXPRESS_ROUNDS;

export type GameMode = {
  museum: MuseumFilter;
  region: RegionFilter;
  culture: CultureFilter;
  scoring: ScoringFilter;
  era: EraFilter;
  objectType: ObjectTypeFilter;
  rounds: RoundsFilter;
  /** Hide title/medium until reveal (GeoGuessr-style photo play). */
  photoOnly: boolean;
};

export const CLASSIC_MODE: GameMode = {
  museum: "both",
  region: "any",
  culture: "any",
  scoring: "both",
  era: "any",
  objectType: "any",
  rounds: DEFAULT_ROUNDS,
  photoOnly: false,
};

const REGION_PLACE_REGIONS: Record<Exclude<RegionFilter, "any">, string[]> = {
  asia: [
    "East Asia",
    "South Asia",
    "Southeast Asia",
    "Central Asia",
    "Himalayas",
  ],
  europe: [
    "Southern Europe",
    "Western Europe",
    "Central Europe",
    "Northern Europe",
    "Eastern Europe",
    "Eastern Mediterranean",
  ],
  africa: ["North Africa", "Northeast Africa", "Africa", "Maghreb"],
  americas: ["Central America", "South America", "North America"],
  "west-asia": ["West Asia"],
  oceania: ["Pacific", "Oceania"],
};

const REGION_QUERIES: Record<Exclude<RegionFilter, "any">, string[]> = {
  asia: ["China", "Japan", "Korea", "India", "Indonesia", "Thailand"],
  europe: ["France", "Italy", "Spain", "Britain", "Netherlands", "Greece", "Rome"],
  africa: ["Egypt", "Africa", "Morocco"],
  americas: ["Mexico", "Peru", "United States"],
  "west-asia": ["Persia", "Turkey", "Syria", "Iraq"],
  oceania: ["Oceania", "Australia"],
};

type CultureSpec = {
  queries: string[];
  needles: string[];
};

const CULTURE_SPECS: Record<Exclude<CultureFilter, "any">, CultureSpec> = {
  egypt: { queries: ["Egypt"], needles: ["egypt", "egyptian", "nubia"] },
  china: { queries: ["China"], needles: ["china", "chinese"] },
  japan: { queries: ["Japan"], needles: ["japan", "japanese"] },
  greece: { queries: ["Greece"], needles: ["greece", "greek", "hellenic", "aegean"] },
  rome: { queries: ["Rome", "Italy"], needles: ["rome", "roman", "italy", "italian", "etruscan"] },
  india: { queries: ["India"], needles: ["india", "indian", "mughal", "gandhara"] },
  mesoamerica: {
    queries: ["Mexico"],
    needles: ["mexico", "mexican", "aztec", "maya", "mayan", "olmec", "mesoamerica"],
  },
  andes: { queries: ["Peru"], needles: ["peru", "peruvian", "inca", "andes", "nazca", "moche"] },
  persia: {
    queries: ["Persia", "Iran"],
    needles: ["persia", "persian", "iran", "iranian"],
  },
  africa: {
    queries: ["Africa"],
    needles: ["africa", "african", "mali", "benin", "yoruba", "ethiopia"],
  },
};

const OBJECT_TYPE_KEYWORDS: Record<
  Exclude<ObjectTypeFilter, "any">,
  string[]
> = {
  ceramics: [
    "ceramic",
    "ceramics",
    "porcelain",
    "pottery",
    "earthenware",
    "stoneware",
    "terracotta",
    "faience",
  ],
  painting: [
    "painting",
    "paintings",
    "oil on",
    "watercolor",
    "watercolour",
    "tempera",
    "fresco",
    "canvas",
    "panel painting",
  ],
  sculpture: [
    "sculpture",
    "sculptures",
    "statue",
    "statuette",
    "bust",
    "relief",
    "carving",
  ],
  textile: [
    "textile",
    "textiles",
    "silk",
    "tapestry",
    "embroidery",
    "carpet",
    "rug",
    "costume",
    "garment",
  ],
  metalwork: [
    "metalwork",
    "silver",
    "gold",
    "bronze",
    "jewelry",
    "jewellery",
    "gilt",
    "enamel",
  ],
};

/** Short search terms appended to museum API queries. */
const OBJECT_TYPE_SEARCH: Record<Exclude<ObjectTypeFilter, "any">, string> = {
  ceramics: "ceramics",
  painting: "painting",
  sculpture: "sculpture",
  textile: "textile",
  metalwork: "silver",
};

export function normalizeMode(input: unknown): GameMode {
  const raw =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  return {
    museum: oneOf(raw.museum, ["both", "met", "cleveland"], "both"),
    region: oneOf(
      raw.region,
      ["any", "asia", "europe", "africa", "americas", "west-asia", "oceania"],
      "any",
    ),
    culture: oneOf(
      raw.culture,
      [
        "any",
        "egypt",
        "china",
        "japan",
        "greece",
        "rome",
        "india",
        "mesoamerica",
        "andes",
        "persia",
        "africa",
      ],
      "any",
    ),
    scoring: oneOf(raw.scoring, ["both", "place", "time"], "both"),
    era: oneOf(raw.era, ["any", "ancient", "medieval", "modern"], "any"),
    objectType: oneOf(
      raw.objectType,
      ["any", "ceramics", "painting", "sculpture", "textile", "metalwork"],
      "any",
    ),
    rounds: raw.rounds === EXPRESS_ROUNDS ? EXPRESS_ROUNDS : DEFAULT_ROUNDS,
    photoOnly: raw.photoOnly === true,
  };
}

function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function parseModeJson(json: string | null | undefined): GameMode {
  if (!json) return { ...CLASSIC_MODE };
  try {
    return normalizeMode(JSON.parse(json));
  } catch {
    return { ...CLASSIC_MODE };
  }
}

export function modeKey(mode: GameMode): string {
  const m = normalizeMode(mode);
  return [
    `mu:${m.museum}`,
    `rg:${m.region}`,
    `cu:${m.culture}`,
    `sc:${m.scoring}`,
    `er:${m.era}`,
    `ot:${m.objectType}`,
    `rd:${m.rounds}`,
    `po:${m.photoOnly ? 1 : 0}`,
  ].join("|");
}

export function isClassicMode(mode: GameMode): boolean {
  return modeKey(mode) === modeKey(CLASSIC_MODE);
}

/** Met geoLocation / CMA q seeds for this mode. */
export function searchQueriesForMode(mode: GameMode): string[] {
  const m = normalizeMode(mode);
  let base: string[];
  if (m.culture !== "any") {
    base = [...CULTURE_SPECS[m.culture].queries];
  } else if (m.region !== "any") {
    base = [...REGION_QUERIES[m.region]];
  } else {
    base = [
      "Egypt",
      "China",
      "Japan",
      "Greece",
      "Rome",
      "Persia",
      "India",
      "Mexico",
      "Peru",
      "France",
      "Italy",
      "Africa",
      "Korea",
      "Turkey",
      "Syria",
      "Iraq",
      "Netherlands",
      "Spain",
      "Britain",
      "Oceania",
    ];
  }

  if (m.objectType !== "any") {
    const term = OBJECT_TYPE_SEARCH[m.objectType];
    return base.map((q) => `${q} ${term}`);
  }
  return base;
}

export function objectTypeSearchTerm(mode: GameMode): string | null {
  const m = normalizeMode(mode);
  return m.objectType === "any" ? null : OBJECT_TYPE_SEARCH[m.objectType];
}

export function yearInEra(year: number, era: EraFilter): boolean {
  if (era === "any") return true;
  if (era === "ancient") return year <= 500;
  if (era === "medieval") return year > 500 && year <= 1500;
  return year > 1500;
}

export function placeInRegion(
  placeRegion: string,
  placeLabel: string,
  region: RegionFilter,
): boolean {
  if (region === "any") return true;
  const allowed = REGION_PLACE_REGIONS[region];
  if (allowed.includes(placeRegion)) return true;
  // Oceania label sometimes stored as place label with region Pacific/Oceania
  if (region === "oceania") {
    const blob = `${placeRegion} ${placeLabel}`.toLowerCase();
    return /ocean|pacific|polynes|australia|hawaii|maori/.test(blob);
  }
  return false;
}

export function placeMatchesCulture(
  parts: Array<string | null | undefined>,
  culture: CultureFilter,
): boolean {
  if (culture === "any") return true;
  const needles = CULTURE_SPECS[culture].needles;
  const blob = parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return needles.some((n) => blob.includes(n));
}

export function textMatchesObjectType(
  parts: Array<string | null | undefined>,
  objectType: ObjectTypeFilter,
): boolean {
  if (objectType === "any") return true;
  const keys = OBJECT_TYPE_KEYWORDS[objectType];
  const blob = parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return keys.some((k) => blob.includes(k));
}

export type ModeMatchInput = {
  year: number;
  placeRegion: string;
  placeLabel: string;
  cultureText?: string | null;
  medium?: string | null;
  classification?: string | null;
  objectName?: string | null;
  type?: string | null;
  technique?: string | null;
  department?: string | null;
  title?: string | null;
};

export function matchesMode(mode: GameMode, input: ModeMatchInput): boolean {
  const m = normalizeMode(mode);
  if (!yearInEra(input.year, m.era)) return false;
  if (!placeInRegion(input.placeRegion, input.placeLabel, m.region)) return false;
  if (
    !placeMatchesCulture(
      [input.cultureText, input.placeLabel, input.title, input.department],
      m.culture,
    )
  ) {
    return false;
  }
  if (
    !textMatchesObjectType(
      [
        input.medium,
        input.classification,
        input.objectName,
        input.type,
        input.technique,
        input.title,
        input.department,
      ],
      m.objectType,
    )
  ) {
    return false;
  }
  return true;
}

export const MODE_STORAGE_KEY = "artefactum-game-mode";
