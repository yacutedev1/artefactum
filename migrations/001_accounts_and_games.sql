create table if not exists users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

create table if not exists games (
  id uuid primary key,
  user_id uuid references users (id) on delete cascade,
  status text not null default 'active',
  round_count int not null default 0,
  total_score int not null default 0,
  avg_geo double precision,
  avg_time double precision,
  best_round_score int,
  worst_round_score int,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists games_user_id_started_at_idx on games (user_id, started_at desc);

create table if not exists rounds (
  id uuid primary key,
  game_id uuid not null references games (id) on delete cascade,
  round_number int not null,
  artifact_title text,
  artifact_source text,
  geo_score int not null default 0,
  time_score int not null default 0,
  hint_penalty int not null default 0,
  total_score int not null default 0,
  distance_km int not null default 0,
  year_delta int not null default 0,
  guess_lat double precision,
  guess_lng double precision,
  guess_year int,
  created_at timestamptz not null default now(),
  unique (game_id, round_number)
);

create index if not exists rounds_game_id_idx on rounds (game_id);
