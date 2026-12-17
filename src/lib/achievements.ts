import { sql } from "./db";
import type { AchievementPublic, PublicRoundStat } from "./types";

export type AchievementDef = {
  id: string;
  titleEn: string;
  titleRu: string;
  blurbEn: string;
  blurbRu: string;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "egypt_10",
    titleEn: "Nile Cabinet",
    titleRu: "Кабинет Нила",
    blurbEn: "Finish 10 rounds with Egyptian finds",
    blurbRu: "10 раундов с египетскими находками",
  },
  {
    id: "close_50km",
    titleEn: "Cartographer’s Eye",
    titleRu: "Глаз картографа",
    blurbEn: "Pin within 50 km of the true place",
    blurbRu: "Метка в пределах 50 км от верного места",
  },
  {
    id: "era_20y",
    titleEn: "Chronometer",
    titleRu: "Хронометр",
    blurbEn: "Guess the year within ±20",
    blurbRu: "Угадать год с точностью ±20",
  },
  {
    id: "perfect_round",
    titleEn: "Exact Match",
    titleRu: "Точное попадание",
    blurbEn: "Score 9000+ in a single round",
    blurbRu: "9000+ очков за один раунд",
  },
  {
    id: "games_5",
    titleEn: "Regular Visitor",
    titleRu: "Завсегдатай",
    blurbEn: "Finish 5 games on this account",
    blurbRu: "Завершить 5 игр на аккаунте",
  },
  {
    id: "streak_3",
    titleEn: "Three-Day Pass",
    titleRu: "Пропуск на три дня",
    blurbEn: "Keep a 3-day play streak",
    blurbRu: "Серия игры 3 дня подряд",
  },
  {
    id: "china_5",
    titleEn: "Silk Shelf",
    titleRu: "Шелковая полка",
    blurbEn: "Five rounds with Chinese finds",
    blurbRu: "Пять раундов с китайскими находками",
  },
  {
    id: "photo_finish",
    titleEn: "Silent Gallery",
    titleRu: "Тихая галерея",
    blurbEn: "Finish a photo-only game",
    blurbRu: "Завершить игру в режиме «только фото»",
  },
];

function egyptish(s: string | null | undefined): boolean {
  return /egypt|егип|nubia|nile/i.test(s || "");
}

function chinaish(s: string | null | undefined): boolean {
  return /china|chinese|китай|han |tang |ming |qing /i.test(s || "");
}

export async function listUserAchievements(
  userId: string,
): Promise<AchievementPublic[]> {
  const rows = await sql<{
    achievement_id: string;
    unlocked_at: string | Date;
    meta: string | null;
  }>(
    `select achievement_id, unlocked_at, meta from user_achievements where user_id = $1`,
    [userId],
  );
  const unlocked = new Map(
    rows.map((r) => [
      r.achievement_id,
      r.unlocked_at instanceof Date
        ? r.unlocked_at.toISOString()
        : String(r.unlocked_at),
    ]),
  );

  const egyptCount = await countCultureRounds(userId, egyptish);
  const chinaCount = await countCultureRounds(userId, chinaish);

  return ACHIEVEMENTS.map((a) => {
    let progress: number | undefined;
    let target: number | undefined;
    if (a.id === "egypt_10") {
      progress = egyptCount;
      target = 10;
    } else if (a.id === "china_5") {
      progress = chinaCount;
      target = 5;
    }
    return {
      id: a.id,
      titleEn: a.titleEn,
      titleRu: a.titleRu,
      blurbEn: a.blurbEn,
      blurbRu: a.blurbRu,
      unlockedAt: unlocked.get(a.id) ?? null,
      progress,
      target,
    };
  });
}

async function countCultureRounds(
  userId: string,
  pred: (s: string | null) => boolean,
): Promise<number> {
  const rows = await sql<{ answer_place_label: string | null; artifact_title: string | null }>(
    `select r.answer_place_label, r.artifact_title
     from rounds r
     inner join games g on g.id = r.game_id
     where g.user_id = $1 and g.status = 'finished'`,
    [userId],
  );
  return rows.filter(
    (r) => pred(r.answer_place_label) || pred(r.artifact_title),
  ).length;
}

export async function unlockAchievement(
  userId: string,
  achievementId: string,
  meta?: string,
): Promise<boolean> {
  const existing = await sql<{ achievement_id: string }>(
    `select achievement_id from user_achievements
     where user_id = $1 and achievement_id = $2 limit 1`,
    [userId, achievementId],
  );
  if (existing[0]) return false;
  await sql(
    `insert into user_achievements (user_id, achievement_id, unlocked_at, meta)
     values ($1, $2, $3, $4)`,
    [userId, achievementId, new Date().toISOString(), meta ?? null],
  );
  return true;
}

export async function evaluateAchievements(input: {
  userId: string;
  rounds: PublicRoundStat[];
  finishedGamesCount: number;
  streakCurrent: number;
  photoOnly: boolean;
}): Promise<AchievementPublic[]> {
  const newly: AchievementPublic[] = [];
  const def = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;

  const mark = async (id: string) => {
    const ok = await unlockAchievement(input.userId, id);
    if (ok) {
      const a = def(id);
      newly.push({
        id: a.id,
        titleEn: a.titleEn,
        titleRu: a.titleRu,
        blurbEn: a.blurbEn,
        blurbRu: a.blurbRu,
        unlockedAt: new Date().toISOString(),
      });
    }
  };

  if (input.rounds.some((r) => r.distanceKm <= 50)) await mark("close_50km");
  if (input.rounds.some((r) => r.yearDelta <= 20)) await mark("era_20y");
  if (input.rounds.some((r) => r.totalScore >= 9000)) await mark("perfect_round");
  if (input.finishedGamesCount >= 5) await mark("games_5");
  if (input.streakCurrent >= 3) await mark("streak_3");
  if (input.photoOnly) await mark("photo_finish");

  const egyptInGame = input.rounds.filter(
    (r) => egyptish(r.answerPlaceLabel) || egyptish(r.artifactTitle),
  ).length;
  if (egyptInGame > 0) {
    const total = await countCultureRounds(input.userId, egyptish);
    if (total >= 10) await mark("egypt_10");
  }
  const chinaInGame = input.rounds.filter(
    (r) => chinaish(r.answerPlaceLabel) || chinaish(r.artifactTitle),
  ).length;
  if (chinaInGame > 0) {
    const total = await countCultureRounds(input.userId, chinaish);
    if (total >= 5) await mark("china_5");
  }

  return newly;
}
