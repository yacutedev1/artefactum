-- SQLite / Cloudflare D1 schema for Artefactum accounts + games.
-- Applied with: npx wrangler d1 execute artefactum-db --remote --file=migrations/d1/0001_init.sql

create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  display_name text,
  created_at text not null default (datetime('now'))
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at text not null,
  created_at text not null default (datetime('now'))
);

create index if not exists sessions_user_id_idx on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

create table if not exists games (
  id text primary key,
  user_id text references users (id) on delete cascade,
  status text not null default 'active',
  round_count integer not null default 0,
  total_score integer not null default 0,
  avg_geo real,
  avg_time real,
  best_round_score integer,
  worst_round_score integer,
  started_at text not null default (datetime('now')),
  finished_at text
);

create index if not exists games_user_id_started_at_idx on games (user_id, started_at desc);

create table if not exists rounds (
  id text primary key,
  game_id text not null references games (id) on delete cascade,
  round_number integer not null,
  artifact_title text,
  artifact_source text,
  geo_score integer not null default 0,
  time_score integer not null default 0,
  hint_penalty integer not null default 0,
  total_score integer not null default 0,
  distance_km integer not null default 0,
  year_delta integer not null default 0,
  guess_lat real,
  guess_lng real,
  guess_year integer,
  created_at text not null default (datetime('now')),
  unique (game_id, round_number)
);

create index if not exists rounds_game_id_idx on rounds (game_id);
