"use client";

import { formatCount, t, type Locale } from "@/lib/i18n";
import type { DuelStatus } from "@/lib/types";

type Props = {
  locale: Locale;
  status: DuelStatus | null;
  shareUrl: string | null;
  onCopy?: () => void;
  copied?: boolean;
};

export default function DuelPanel({
  locale,
  status,
  shareUrl,
  onCopy,
  copied,
}: Props) {
  if (!status && !shareUrl) return null;

  const you = status?.players.find((p) => p.player === status.youPlayer);
  const foe = status?.players.find((p) => p.player !== status.youPlayer);

  return (
    <section className="duel-panel" aria-label={t(locale, "duelTitle")}>
      <div className="duel-panel__head">
        <h3 className="duel-panel__title">{t(locale, "duelTitle")}</h3>
        {status?.code && (
          <span className="duel-panel__badge">{status.code.toUpperCase()}</span>
        )}
      </div>

      {shareUrl && (
        <div className="duel-panel__share">
          <p className="duel-panel__share-hint">{t(locale, "duelInviteHint")}</p>
          <div className="duel-panel__share-row">
            <input
              className="duel-panel__link"
              readOnly
              value={shareUrl}
              aria-label={t(locale, "duelCopy")}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onCopy}
            >
              {copied ? t(locale, "duelCopied") : t(locale, "duelCopy")}
            </button>
          </div>
        </div>
      )}

      {status && (
        <>
          <div className="duel-panel__vs">
            <div className="duel-panel__seat">
              <span className="duel-panel__seat-label">
                {t(locale, "duelYou")}
              </span>
              <strong>{you?.displayName ?? "—"}</strong>
              <span className="duel-panel__seat-score">
                {formatCount(you?.totalScore ?? 0, locale)}
                <small>
                  {" "}
                  · {you?.roundCount ?? 0}/{status.rounds}
                </small>
              </span>
            </div>
            <span className="duel-panel__vs-mark" aria-hidden>
              vs
            </span>
            <div className="duel-panel__seat">
              <span className="duel-panel__seat-label">
                {t(locale, "duelOpponent")}
              </span>
              <strong>
                {foe?.displayName ?? t(locale, "duelWaiting")}
              </strong>
              <span className="duel-panel__seat-score">
                {foe
                  ? `${formatCount(foe.totalScore, locale)} · ${foe.roundCount}/${status.rounds}`
                  : "—"}
              </span>
            </div>
          </div>

          <ol className="duel-panel__rounds">
            {status.compare.map((r) => {
              const lead =
                r.you != null && r.opponent != null
                  ? r.you === r.opponent
                    ? "tie"
                    : r.you > r.opponent
                      ? "win"
                      : "lose"
                  : "";
              return (
                <li key={r.roundNumber} className={lead ? `is-${lead}` : ""}>
                  <span>{t(locale, "duelRound", { i: r.roundNumber })}</span>
                  <span className="duel-panel__round-score">
                    <em>{r.you == null ? "—" : formatCount(r.you, locale)}</em>
                    <span aria-hidden>:</span>
                    <em>
                      {r.opponent == null
                        ? "—"
                        : formatCount(r.opponent, locale)}
                    </em>
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
