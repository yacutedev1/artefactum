/**
 * Daily challenge / streak day key.
 * Timezone: **UTC** (documented). Format YYYY-MM-DD.
 */
export function utcDayKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function utcMonthKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/** Previous UTC calendar day key. */
export function prevUtcDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return utcDayKey(dt);
}

export function seasonBoundsUtc(date = new Date()): { start: string; end: string; label: string } {
  const y = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 0-11
  // Seasons: DJF / MAM / JJA / SON (meteorological, UTC)
  if (month <= 1 || month === 11) {
    const startY = month === 11 ? y : y - 1;
    return {
      start: `${startY}-12-01T00:00:00.000Z`,
      end: `${startY + 1}-03-01T00:00:00.000Z`,
      label: `DJF ${startY}/${String(startY + 1).slice(2)}`,
    };
  }
  if (month <= 4) {
    return {
      start: `${y}-03-01T00:00:00.000Z`,
      end: `${y}-06-01T00:00:00.000Z`,
      label: `MAM ${y}`,
    };
  }
  if (month <= 7) {
    return {
      start: `${y}-06-01T00:00:00.000Z`,
      end: `${y}-09-01T00:00:00.000Z`,
      label: `JJA ${y}`,
    };
  }
  return {
    start: `${y}-09-01T00:00:00.000Z`,
    end: `${y}-12-01T00:00:00.000Z`,
    label: `SON ${y}`,
  };
}
