import { eraHintFromYear } from "./places";

/** Map fine place regions → beginner-friendly continent labels. */
const CONTINENT_BY_REGION: Record<string, string> = {
  "North Africa": "Africa",
  "Northeast Africa": "Africa",
  Africa: "Africa",
  Maghreb: "Africa",
  "Southern Europe": "Europe",
  "Western Europe": "Europe",
  "Central Europe": "Europe",
  "Northern Europe": "Europe",
  "Eastern Europe": "Europe",
  "Eastern Mediterranean": "Europe",
  "East Asia": "Asia",
  "South Asia": "Asia",
  "Southeast Asia": "Asia",
  "Central Asia": "Asia",
  Himalayas: "Asia",
  "West Asia": "Asia",
  "Central America": "Americas",
  "South America": "Americas",
  "North America": "Americas",
  Pacific: "Oceania",
  Oceania: "Oceania",
};

export function continentHintFromRegion(region: string): string {
  return CONTINENT_BY_REGION[region] ?? region;
}

/** Century bucket for beginners (coarser than exact year, finer than era). */
export function centuryHintFromYear(year: number): string {
  if (year <= -3000) return "Before 30th century BCE";
  if (year < 0) {
    const c = Math.ceil(Math.abs(year) / 100);
    return `${ordinal(c)} century BCE`;
  }
  if (year === 0) return "1st century CE";
  const c = Math.ceil(year / 100);
  return `${ordinal(c)} century CE`;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function materialHintFromMedium(medium: string | null | undefined): string {
  const m = medium?.trim();
  if (!m) return "Material unknown";
  // Keep short — first clause / 80 chars
  const cut = m.split(/[.;]/)[0]?.trim() || m;
  return cut.length > 80 ? `${cut.slice(0, 77)}…` : cut;
}

/** Soft aliases: old "region"/"era" tokens still score as continent/century. */
export function normalizeHintId(
  id: string,
): "continent" | "century" | "material" | null {
  if (id === "continent" || id === "region") return "continent";
  if (id === "century" || id === "era") return "century";
  if (id === "material") return "material";
  return null;
}

export { eraHintFromYear };
