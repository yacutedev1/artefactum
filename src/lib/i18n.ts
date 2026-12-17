export type Locale = "ru" | "en";

const strings = {
  en: {
    brand: "Artefactum",
    play: "Play",
    next: "Next artifact",
    guess: "Lock in guess",
    yourGuess: "Your guess",
    dropPin: "Tap the map to place a pin",
    pickYear: "Slide to choose a year",
    year: "Year",
    score: "Score",
    session: "Session",
    geo: "Place",
    time: "Time",
    distance: "Distance",
    yearOff: "Years off",
    km: "km",
    reveal: "Reveal",
    madeIn: "Made in",
    around: "Around",
    museumLink: "View in museum",
    hintRegion: "Hint: region",
    hintEra: "Hint: era",
    hintCost: "−{n} pts",
    loading: "Searching the vaults…",
    error: "Could not load an artifact. Try again.",
    retry: "Retry",
    langRu: "RU",
    langEn: "EN",
    medium: "Medium",
    fromMet: "The Met",
    fromCleveland: "Cleveland Museum of Art",
    perfect: "Exact!",
    close: "Very close",
    far: "Far afield",
    era: "Era",
    region: "Region",
    catalogLoading: "Counting the collections…",
    catalogLine: "{total} open-access artworks with images (Met {met} · Cleveland {cleveland})",
    playLimit: "Play as many rounds as you like — no daily limit.",
    photoOf: "{i} / {n}",
    zoomHint: "Scroll, pinch, or double-click to zoom · drag to pan",
    prevPhoto: "Previous photo",
    nextPhoto: "Next photo",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    largerView: "Larger view",
    closeView: "Close",
  },
  ru: {
    brand: "Artefactum",
    play: "Играть",
    next: "Следующий артефакт",
    guess: "Подтвердить ответ",
    yourGuess: "Ваш ответ",
    dropPin: "Нажмите на карту, чтобы поставить метку",
    pickYear: "Выберите год на шкале",
    year: "Год",
    score: "Очки",
    session: "Сессия",
    geo: "Место",
    time: "Время",
    distance: "Расстояние",
    yearOff: "Разница лет",
    km: "км",
    reveal: "Ответ",
    madeIn: "Создано в",
    around: "Около",
    museumLink: "Страница музея",
    hintRegion: "Подсказка: регион",
    hintEra: "Подсказка: эпоха",
    hintCost: "−{n} очк.",
    loading: "Ищем в запасниках…",
    error: "Не удалось загрузить артефакт. Попробуйте ещё раз.",
    retry: "Ещё раз",
    langRu: "RU",
    langEn: "EN",
    medium: "Материал",
    fromMet: "Метрополитен-музей",
    fromCleveland: "Музей искусства Кливленда",
    perfect: "Точно!",
    close: "Очень близко",
    far: "Далеко",
    era: "Эпоха",
    region: "Регион",
    catalogLoading: "Считаем коллекции…",
    catalogLine:
      "{total} предметов искусства с фото в открытом доступе (Мет {met} · Кливленд {cleveland})",
    playLimit: "Играть можно сколько угодно — лимита раундов нет.",
    photoOf: "{i} / {n}",
    zoomHint: "Колёсико, щипок или двойной клик — зум · перетаскивайте",
    prevPhoto: "Предыдущее фото",
    nextPhoto: "Следующее фото",
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    largerView: "Крупнее",
    closeView: "Закрыть",
  },
} as const;

export type StringKey = keyof typeof strings.en;

export function t(locale: Locale, key: StringKey, vars?: Record<string, string | number>): string {
  let value: string = strings[locale][key] ?? strings.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.split(`{${k}}`).join(String(v));
    }
  }
  return value;
}

export const LANG_STORAGE_KEY = "artefactum-lang";

export function formatCount(n: number, locale: Locale): string {
  return n.toLocaleString(locale === "ru" ? "ru-RU" : "en-US");
}
