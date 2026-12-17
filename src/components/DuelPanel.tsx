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

  return (
    <section className="duel-panel" aria-label={t(locale, "duelTitle")}>
      <h3 className="duel-panel__title">{t(locale, "duelTitle")}</h3>
      {shareUrl && (
        <div className="duel-panel__share">
          <code className="duel-panel__code">{status?.code || ""}</code>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCopy}>
            {copied ? t(locale, "duelCopied") : t(locale, "duelCopy")}
          </button>
        </div>
      )}
      {status && (
        <>
          <ul className="duel-panel__players">
            {status.players.map((p) => (
              <li key={p.gameId}>
                <strong>
                  {p.displayName}
                  {status.youPlayer === p.player ? ` · ${t(locale, "duelYou")}` : ""}
                </strong>
                <span>
                  {formatCount(p.totalScore, locale)} · {p.roundCount}/
                  {status.rounds}
                  {p.finished ? ` · ${t(locale, "duelDone")}` : ""}
                </span>
              </li>
            ))}
            {status.players.length < 2 && (
              <li className="duel-panel__waiting">{t(locale, "duelWaiting")}</li>
            )}
          </ul>
          <ol className="duel-panel__rounds">
            {status.compare.map((r) => (
              <li key={r.roundNumber}>
                <span>
                  {t(locale, "duelRound", { i: r.roundNumber })}
                </span>
                <span>
                  {r.you == null ? "—" : formatCount(r.you, locale)}
                  {" : "}
                  {r.opponent == null ? "—" : formatCount(r.opponent, locale)}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
