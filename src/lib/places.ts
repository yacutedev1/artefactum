/** Curated place → coordinates for museum culture/geography labels. */

export type PlaceHit = {
  lat: number;
  lng: number;
  label: string;
  region: string;
};

const PLACES: Array<{ keys: string[]; lat: number; lng: number; label: string; region: string }> = [
  { keys: ["egypt", "egyptian", "nile", "thebes", "memphis", "luxor", "cairo"], lat: 26.8, lng: 31.2, label: "Egypt", region: "North Africa" },
  { keys: ["nubia", "nubian", "kush"], lat: 18.5, lng: 31.8, label: "Nubia", region: "Northeast Africa" },
  { keys: ["greece", "greek", "hellenic", "athens", "attica", "cyclades", "crete", "mycenae", "aegean"], lat: 37.98, lng: 23.72, label: "Greece", region: "Southern Europe" },
  { keys: ["rome", "roman", "italy", "italian", "etruscan", "etruria", "florence", "venice", "naples", "pompeii"], lat: 41.9, lng: 12.5, label: "Italy", region: "Southern Europe" },
  { keys: ["china", "chinese", "han", "tang", "ming", "qing", "song", "yuan", "shanghai", "beijing", "xi'an"], lat: 34.3, lng: 108.9, label: "China", region: "East Asia" },
  { keys: ["japan", "japanese", "edo", "meiji", "kyoto", "tokyo", "osaka"], lat: 35.0, lng: 135.8, label: "Japan", region: "East Asia" },
  { keys: ["korea", "korean", "joseon", "goryeo"], lat: 37.5, lng: 127.0, label: "Korea", region: "East Asia" },
  { keys: ["india", "indian", "mughal", "gandhara", "mathura", "delhi", "rajasthan", "bengal"], lat: 27.5, lng: 77.5, label: "India", region: "South Asia" },
  { keys: ["persia", "persian", "iran", "iranian", "achaemenid", "sassanian", "safavid", "tehran", "isfahan"], lat: 32.7, lng: 51.7, label: "Iran / Persia", region: "West Asia" },
  { keys: ["mesopotamia", "sumerian", "akkadian", "assyria", "assyrian", "babylon", "babylonian", "iraq", "ur", "nineveh"], lat: 33.3, lng: 44.4, label: "Mesopotamia", region: "West Asia" },
  { keys: ["turkey", "anatolia", "ottoman", "byzantine", "byzantium", "constantinople", "istanbul", "hittite"], lat: 39.9, lng: 32.9, label: "Anatolia / Turkey", region: "West Asia" },
  { keys: ["syria", "syrian", "levant", "phoenicia", "phoenician", "lebanon", "beirut"], lat: 33.5, lng: 36.3, label: "Levant", region: "West Asia" },
  { keys: ["israel", "palestine", "judea", "jerusalem", "canaan"], lat: 31.8, lng: 35.2, label: "Levant", region: "West Asia" },
  { keys: ["france", "french", "paris", "gaul", "burgundy", "lyon"], lat: 48.85, lng: 2.35, label: "France", region: "Western Europe" },
  { keys: ["spain", "spanish", "iberia", "andalusia", "madrid", "catalonia"], lat: 40.4, lng: -3.7, label: "Spain", region: "Southern Europe" },
  { keys: ["portugal", "portuguese", "lisbon"], lat: 38.7, lng: -9.1, label: "Portugal", region: "Southern Europe" },
  { keys: ["germany", "german", "prussia", "bavaria", "cologne", "berlin"], lat: 50.9, lng: 6.96, label: "Germany", region: "Central Europe" },
  { keys: ["netherlands", "dutch", "holland", "amsterdam", "flemish", "flanders", "belgium", "belgian", "antwerp"], lat: 52.37, lng: 4.9, label: "Low Countries", region: "Western Europe" },
  { keys: ["britain", "british", "england", "english", "london", "scotland", "scottish", "wales", "ireland", "irish"], lat: 51.5, lng: -0.12, label: "British Isles", region: "Northern Europe" },
  { keys: ["russia", "russian", "moscow", "st. petersburg", "novgorod"], lat: 55.75, lng: 37.62, label: "Russia", region: "Eastern Europe" },
  { keys: ["scandinavia", "sweden", "swedish", "norway", "norwegian", "denmark", "danish", "viking", "norse"], lat: 59.3, lng: 18.1, label: "Scandinavia", region: "Northern Europe" },
  { keys: ["mexico", "mexican", "aztec", "maya", "mayan", "olmec", "teotihuacan", "yucatan"], lat: 19.4, lng: -99.1, label: "Mexico / Mesoamerica", region: "Central America" },
  { keys: ["peru", "peruvian", "inca", "inca", "andes", "nazca", "moche"], lat: -13.5, lng: -71.97, label: "Andes / Peru", region: "South America" },
  { keys: ["united states", "american", "usa", "new york", "new england"], lat: 40.7, lng: -74.0, label: "United States", region: "North America" },
  { keys: ["africa", "african", "west africa", "mali", "benin", "nigeria", "yoruba", "congo", "ethiopia", "ethiopian"], lat: 9.0, lng: 8.0, label: "West / Central Africa", region: "Africa" },
  { keys: ["indonesia", "javanese", "java", "bali", "borneo"], lat: -7.8, lng: 110.4, label: "Indonesia", region: "Southeast Asia" },
  { keys: ["thailand", "thai", "siam", "cambodia", "khmer", "angkor", "vietnam", "vietnamese"], lat: 13.4, lng: 103.9, label: "Mainland Southeast Asia", region: "Southeast Asia" },
  { keys: ["tibet", "tibetan", "nepal", "nepalese", "himalaya"], lat: 29.65, lng: 91.1, label: "Himalayas", region: "South Asia" },
  { keys: ["oceania", "polynesia", "polynesian", "hawaii", "maori", "new zealand", "papua", "melanesia"], lat: -17.7, lng: -149.4, label: "Oceania", region: "Pacific" },
  { keys: ["cyprus", "cypriot"], lat: 35.1, lng: 33.4, label: "Cyprus", region: "Eastern Mediterranean" },
  { keys: ["austria", "austrian", "vienna", "hungary", "hungarian", "czech", "prague", "poland", "polish"], lat: 48.2, lng: 16.37, label: "Central Europe", region: "Central Europe" },
  { keys: ["switzerland", "swiss"], lat: 46.95, lng: 7.45, label: "Switzerland", region: "Central Europe" },
  { keys: ["canada", "canadian"], lat: 45.5, lng: -73.6, label: "Canada", region: "North America" },
  { keys: ["australia", "australian", "aboriginal"], lat: -25.0, lng: 134.0, label: "Australia", region: "Oceania" },
  { keys: ["morocco", "moroccan", "tunisia", "algiers", "algeria", "maghreb"], lat: 31.6, lng: -7.98, label: "Maghreb", region: "North Africa" },
  { keys: ["afghanistan", "afghan", "bactria", "kushan"], lat: 34.5, lng: 69.2, label: "Afghanistan / Bactria", region: "Central Asia" },
  { keys: ["central asia", "uzbekistan", "samarkand", "silk road", "mongolia", "mongolian"], lat: 39.65, lng: 66.96, label: "Central Asia", region: "Central Asia" },
];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolvePlace(parts: Array<string | null | undefined>): PlaceHit | null {
  const joined = normalize(parts.filter(Boolean).join(" | "));
  if (!joined) return null;

  let best: { score: number; hit: PlaceHit } | null = null;

  for (const place of PLACES) {
    for (const key of place.keys) {
      if (joined.includes(key)) {
        const score = key.length;
        if (!best || score > best.score) {
          best = {
            score,
            hit: {
              lat: place.lat,
              lng: place.lng,
              label: place.label,
              region: place.region,
            },
          };
        }
      }
    }
  }

  return best?.hit ?? null;
}

export function eraHintFromYear(year: number): string {
  if (year < -3000) return "Prehistoric / early antiquity";
  if (year < -1000) return "Bronze Age / early civilizations";
  if (year < 0) return "Classical antiquity (BCE)";
  if (year < 500) return "Late antiquity";
  if (year < 1000) return "Early Middle Ages";
  if (year < 1400) return "High / Late Middle Ages";
  if (year < 1600) return "Renaissance / early modern";
  if (year < 1800) return "17th–18th century";
  if (year < 1900) return "19th century";
  if (year < 2000) return "20th century";
  return "Contemporary";
}
