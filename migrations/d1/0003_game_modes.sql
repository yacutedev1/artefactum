-- Persist selected play mode on each game (JSON + stable key for leaderboards).
-- Apply: npx wrangler d1 migrations apply artefactum-db --remote

alter table games add column mode_json text;
alter table games add column mode_key text;

create index if not exists games_mode_key_idx on games (mode_key);
