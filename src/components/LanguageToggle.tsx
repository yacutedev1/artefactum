"use client";

import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

type Props = {
  locale: Locale;
  onChange: (locale: Locale) => void;
};

export default function LanguageToggle({ locale, onChange }: Props) {
  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      <button
        type="button"
        className={locale === "ru" ? "is-active" : ""}
        onClick={() => onChange("ru")}
      >
        {t(locale, "langRu")}
      </button>
      <button
        type="button"
        className={locale === "en" ? "is-active" : ""}
        onClick={() => onChange("en")}
      >
        {t(locale, "langEn")}
      </button>
    </div>
  );
}
