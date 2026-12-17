-- Feature pack: duels, daily challenge, achievements, streaks (additive).
-- Day keys use UTC (YYYY-MM-DD). Apply:
--   npx wrangler d1 migrations apply artefactum-db --remote

alter table games add column duel_id text;
alter table games add column duel_player integer;
alter table games add column is_daily integer not null default 0;

create index if not exists games_duel_id_idx on games (duel_id);
create index if not exists games_finished_at_idx on games (finished_at);

create table if not exists duels (
  id text primary key,
  code text not null unique,
  rounds integer not null default 5,
  mode_json text not null,
  artifacts_json text not null,
  created_by text references users (id) on delete set null,
  created_at text not null default (datetime('now'))
);

create index if not exists duels_code_idx on duels (code);

create table if not exists daily_challenges (
  day_key text primary key,
  artifact_json text not null,
  created_at text not null default (datetime('now'))
);

create table if not exists daily_attempts (
  id text primary key,
  day_key text not null references daily_challenges (day_key) on delete cascade,
  user_id text references users (id) on delete cascade,
  guest_key text,
  display_name text,
  distance_km integer not null default 0,
  year_delta integer not null default 0,
  total_score integer not null default 0,
  guess_lat real,
  guess_lng real,
  guess_year integer,
  created_at text not null default (datetime('now'))
);

create index if not exists daily_attempts_day_user_idx
  on daily_attempts (day_key, user_id);
create index if not exists daily_attempts_day_guest_idx
  on daily_attempts (day_key, guest_key);
create index if not exists daily_attempts_day_score_idx
  on daily_attempts (day_key, total_score desc);

create table if not exists user_achievements (
  user_id text not null references users (id) on delete cascade,
  achievement_id text not null,
  unlocked_at text not null default (datetime('now')),
  meta text,
  primary key (user_id, achievement_id)
);

create index if not exists user_achievements_user_idx on user_achievements (user_id);

alter table users add column streak_current integer not null default 0;
alter table users add column streak_best integer not null default 0;
alter table users add column streak_last_day text;
alter table users add column season_score integer not null default 0;
