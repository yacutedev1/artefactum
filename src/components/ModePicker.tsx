"use client";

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

type Props = {
  locale: Locale;
  mode: GameMode;
  onChange: (mode: GameMode) => void;
  onDaily?: () => void;
  onDuel?: () => void;
  busy?: boolean;
};

type Opt<T extends string> = { value: T; labelKey: Parameters<typeof t>[1] };

function ChipRow<T extends string>({
  label,
  value,
  options,
  locale,
  onPick,
  accent,
}: {
  label: string;
  value: T;
  options: Opt<T>[];
  locale: Locale;
  onPick: (v: T) => void;
  accent?: boolean;
}) {
  return (
    <div className={`mode-row ${accent ? "mode-row--accent" : ""}`}>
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

export default function ModePicker({
  locale,
  mode,
  onChange,
  onDaily,
  onDuel,
  busy,
}: Props) {
  const patch = (partial: Partial<GameMode>) => onChange({ ...mode, ...partial });

  return (
    <section className="mode-picker" aria-labelledby="mode-picker-title">
      <header className="mode-picker__head">
        <h2 id="mode-picker-title">{t(locale, "modeTitle")}</h2>
        <p className="mode-picker__hint">{t(locale, "modeClassicHint")}</p>
      </header>

      <div className="mode-picker__specials">
        <p className="mode-row__label">{t(locale, "modeSpecials")}</p>
        <div className="mode-specials">
          <button
            type="button"
            className={`mode-special ${mode.photoOnly ? "is-active" : ""}`}
            onClick={() => patch({ photoOnly: !mode.photoOnly })}
          >
            <span className="mode-special__title">{t(locale, "modePhoto")}</span>
            <span className="mode-special__sub">{t(locale, "modePhotoHint")}</span>
          </button>
          {onDaily && (
            <button
              type="button"
              className="mode-special"
              disabled={busy}
              onClick={onDaily}
            >
              <span className="mode-special__title">{t(locale, "modeDaily")}</span>
              <span className="mode-special__sub">{t(locale, "modeDailyHint")}</span>
            </button>
          )}
          {onDuel && (
            <button
              type="button"
              className="mode-special"
              disabled={busy}
              onClick={onDuel}
            >
              <span className="mode-special__title">{t(locale, "modeDuel")}</span>
              <span className="mode-special__sub">{t(locale, "modeDuelHint")}</span>
            </button>
          )}
        </div>
      </div>

      <div className="mode-picker__group">
        <p className="mode-picker__group-title">{t(locale, "modeGroupWorld")}</p>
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
      </div>

      <div className="mode-picker__group">
        <p className="mode-picker__group-title">{t(locale, "modeGroupRules")}</p>
        <ChipRow
          locale={locale}
          accent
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
          accent
          label={t(locale, "modeRounds")}
          value={String(mode.rounds)}
          options={[
            { value: String(DEFAULT_ROUNDS), labelKey: "modeRoundsClassic" },
            { value: String(EXPRESS_ROUNDS), labelKey: "modeRoundsExpress" },
          ]}
          onPick={(v) =>
            patch({
              rounds: Number(v) === EXPRESS_ROUNDS ? EXPRESS_ROUNDS : DEFAULT_ROUNDS,
            })
          }
        />
      </div>

      <button
        type="button"
        className="btn btn-ghost btn-sm mode-picker__reset"
        onClick={() => onChange({ ...CLASSIC_MODE })}
      >
        {t(locale, "modeReset")}
      </button>
    </section>
  );
}
