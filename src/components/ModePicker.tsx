"use client";

import { useState } from "react";
import {
  CLASSIC_MODE,
  EXPRESS_ROUNDS,
  DEFAULT_ROUNDS,
  type CultureFilter,
  type EraFilter,
  type GameMode,
  type MuseumFilter,
  type ObjectTypeFilter,
  type RegionFilter,
  type ScoringFilter,
} from "@/lib/game-modes";
import { t, type Locale } from "@/lib/i18n";

export type Experience = "classic" | "photo" | "daily" | "duel";

type Props = {
  locale: Locale;
  mode: GameMode;
  onChange: (mode: GameMode) => void;
  experience: Experience;
  onExperience: (exp: Experience) => void;
  onDaily?: () => void;
  onDuelCreate?: () => void;
  onDuelJoin?: (code: string) => void;
  busy?: boolean;
};

type Opt<T extends string> = { value: T; labelKey: Parameters<typeof t>[1] };

function ChipRow<T extends string>({
  label,
  value,
  options,
  locale,
  onPick,
}: {
  label: string;
  value: T;
  options: Opt<T>[];
  locale: Locale;
  onPick: (v: T) => void;
}) {
  return (
    <div className="mode-row">
      <p className="mode-row__label">{label}</p>
      <div className="mode-row__chips" role="group" aria-label={label}>
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`mode-chip ${value === opt.value ? "is-active" : ""}`}
            onClick={() => onPick(opt.value)}
          >
            {t(locale, opt.labelKey)}
          </button>
        ))}
      </div>
    </div>
  );
}

const MUSEUMS: Opt<MuseumFilter>[] = [
  { value: "both", labelKey: "modeMuseumBoth" },
  { value: "met", labelKey: "modeMuseumMet" },
  { value: "cleveland", labelKey: "modeMuseumCleveland" },
];

const REGIONS: Opt<RegionFilter>[] = [
  { value: "any", labelKey: "modeRegionAny" },
  { value: "asia", labelKey: "modeRegionAsia" },
  { value: "europe", labelKey: "modeRegionEurope" },
  { value: "africa", labelKey: "modeRegionAfrica" },
  { value: "americas", labelKey: "modeRegionAmericas" },
  { value: "west-asia", labelKey: "modeRegionWestAsia" },
  { value: "oceania", labelKey: "modeRegionOceania" },
];

const CULTURES: Opt<CultureFilter>[] = [
  { value: "any", labelKey: "modeCultureAny" },
  { value: "egypt", labelKey: "modeCultureEgypt" },
  { value: "china", labelKey: "modeCultureChina" },
  { value: "japan", labelKey: "modeCultureJapan" },
  { value: "greece", labelKey: "modeCultureGreece" },
  { value: "rome", labelKey: "modeCultureRome" },
  { value: "india", labelKey: "modeCultureIndia" },
  { value: "mesoamerica", labelKey: "modeCultureMesoamerica" },
  { value: "andes", labelKey: "modeCultureAndes" },
  { value: "persia", labelKey: "modeCulturePersia" },
  { value: "africa", labelKey: "modeCultureAfrica" },
];

const SCORING: Opt<ScoringFilter>[] = [
  { value: "both", labelKey: "modeScoringBoth" },
  { value: "place", labelKey: "modeScoringPlace" },
  { value: "time", labelKey: "modeScoringTime" },
];

const ERAS: Opt<EraFilter>[] = [
  { value: "any", labelKey: "modeEraAny" },
  { value: "ancient", labelKey: "modeEraAncient" },
  { value: "medieval", labelKey: "modeEraMedieval" },
  { value: "modern", labelKey: "modeEraModern" },
];

const OBJECTS: Opt<ObjectTypeFilter>[] = [
  { value: "any", labelKey: "modeObjectAny" },
  { value: "ceramics", labelKey: "modeObjectCeramics" },
  { value: "painting", labelKey: "modeObjectPainting" },
  { value: "sculpture", labelKey: "modeObjectSculpture" },
  { value: "textile", labelKey: "modeObjectTextile" },
  { value: "metalwork", labelKey: "modeObjectMetalwork" },
];

const EXPERIENCES: Array<{
  id: Experience;
  title: Parameters<typeof t>[1];
  sub: Parameters<typeof t>[1];
}> = [
  { id: "classic", title: "modeExpClassic", sub: "modeExpClassicHint" },
  { id: "photo", title: "modePhoto", sub: "modePhotoHint" },
  { id: "daily", title: "modeDaily", sub: "modeDailyHint" },
  { id: "duel", title: "modeDuel", sub: "modeDuelHint" },
];

export default function ModePicker({
  locale,
  mode,
  onChange,
  experience,
  onExperience,
  onDaily,
  onDuelCreate,
  onDuelJoin,
  busy,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const patch = (partial: Partial<GameMode>) => onChange({ ...mode, ...partial });

  const pickExperience = (exp: Experience) => {
    onExperience(exp);
    if (exp === "photo") patch({ photoOnly: true });
    else if (exp === "classic") patch({ photoOnly: false });
  };

  const normalizeJoinInput = (raw: string) => {
    const trimmed = raw.trim();
    try {
      const url = new URL(trimmed);
      const fromQuery = url.searchParams.get("duel");
      if (fromQuery) return fromQuery.trim();
    } catch {
      /* not a URL */
    }
    const match = trimmed.match(/[?&]duel=([a-z0-9_-]+)/i);
    if (match?.[1]) return match[1];
    return trimmed.replace(/^\/+/, "");
  };

  return (
    <section className="mode-picker" aria-labelledby="mode-picker-title">
      <header className="mode-picker__head">
        <h2 id="mode-picker-title">{t(locale, "modeTitle")}</h2>
        <p className="mode-picker__hint">{t(locale, "modePickerLead")}</p>
      </header>

      <div className="mode-exp" role="radiogroup" aria-label={t(locale, "modeSpecials")}>
        {EXPERIENCES.map((exp) => (
          <button
            key={exp.id}
            type="button"
            role="radio"
            aria-checked={experience === exp.id}
            className={`mode-exp__card ${experience === exp.id ? "is-active" : ""}`}
            onClick={() => pickExperience(exp.id)}
          >
            <span className="mode-exp__title">{t(locale, exp.title)}</span>
            <span className="mode-exp__sub">{t(locale, exp.sub)}</span>
          </button>
        ))}
      </div>

      {(experience === "classic" || experience === "photo") && (
        <div className="mode-picker__filters">
          <button
            type="button"
            className="mode-picker__filters-toggle"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            {filtersOpen
              ? t(locale, "modeFiltersHide")
              : t(locale, "modeFiltersShow")}
          </button>

          {filtersOpen && (
            <div className="mode-picker__filters-body">
              <ChipRow
                locale={locale}
                label={t(locale, "modeMuseum")}
                value={mode.museum}
                options={MUSEUMS}
                onPick={(museum) => patch({ museum })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeRegion")}
                value={mode.region}
                options={REGIONS}
                onPick={(region) => patch({ region })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeCulture")}
                value={mode.culture}
                options={CULTURES}
                onPick={(culture) => patch({ culture })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeScoring")}
                value={mode.scoring}
                options={SCORING}
                onPick={(scoring) => patch({ scoring })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeEra")}
                value={mode.era}
                options={ERAS}
                onPick={(era) => patch({ era })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeObject")}
                value={mode.objectType}
                options={OBJECTS}
                onPick={(objectType) => patch({ objectType })}
              />
              <ChipRow
                locale={locale}
                label={t(locale, "modeRounds")}
                value={String(mode.rounds)}
                options={[
                  {
                    value: String(DEFAULT_ROUNDS),
                    labelKey: "modeRoundsClassic",
                  },
                  {
                    value: String(EXPRESS_ROUNDS),
                    labelKey: "modeRoundsExpress",
                  },
                ]}
                onPick={(v) =>
                  patch({
                    rounds:
                      Number(v) === EXPRESS_ROUNDS
                        ? EXPRESS_ROUNDS
                        : DEFAULT_ROUNDS,
                  })
                }
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm mode-picker__reset"
                onClick={() => {
                  onChange({
                    ...CLASSIC_MODE,
                    photoOnly: experience === "photo",
                  });
                }}
              >
                {t(locale, "modeReset")}
              </button>
            </div>
          )}
        </div>
      )}

      {experience === "daily" && (
        <div className="mode-picker__action">
          <p className="mode-picker__action-copy">{t(locale, "dailySub")}</p>
          <button
            type="button"
            className="btn btn-primary btn-cta"
            disabled={busy}
            onClick={onDaily}
          >
            {t(locale, "dailyPlay")}
          </button>
        </div>
      )}

      {experience === "duel" && (
        <div className="mode-picker__action mode-picker__duel">
          <p className="mode-picker__action-copy">{t(locale, "duelLobbyHint")}</p>
          <div className="mode-picker__duel-filters">
            <ChipRow
              locale={locale}
              label={t(locale, "modeRounds")}
              value={String(mode.rounds)}
              options={[
                { value: String(DEFAULT_ROUNDS), labelKey: "modeRoundsClassic" },
                { value: String(EXPRESS_ROUNDS), labelKey: "modeRoundsExpress" },
              ]}
              onPick={(v) =>
                patch({
                  rounds:
                    Number(v) === EXPRESS_ROUNDS
                      ? EXPRESS_ROUNDS
                      : DEFAULT_ROUNDS,
                })
              }
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-cta"
            disabled={busy}
            onClick={onDuelCreate}
          >
            {t(locale, "duelCreate")}
          </button>
          <div className="mode-picker__join">
            <label className="mode-row__label" htmlFor="duel-join-code">
              {t(locale, "duelJoinLabel")}
            </label>
            <div className="mode-picker__join-row">
              <input
                id="duel-join-code"
                className="mode-picker__join-input"
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeJoinInput(e.target.value))}
                placeholder={t(locale, "duelJoinPlaceholder")}
                autoCapitalize="characters"
                spellCheck={false}
              />
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy || joinCode.length < 4}
                onClick={() => onDuelJoin?.(normalizeJoinInput(joinCode))}
              >
                {t(locale, "duelJoin")}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
