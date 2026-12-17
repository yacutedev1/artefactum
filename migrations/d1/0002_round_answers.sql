-- Store correct answer coords/year so end-of-game and history maps can replay rounds.
-- Apply: npx wrangler d1 execute artefactum-db --remote --file=migrations/d1/0002_round_answers.sql

alter table rounds add column answer_lat real;
alter table rounds add column answer_lng real;
alter table rounds add column answer_year integer;
alter table rounds add column answer_place_label text;
alter table rounds add column answer_year_label text;
