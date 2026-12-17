-- Store correct answer coords/year so end-of-game and history maps can replay rounds.
alter table rounds add column answer_lat double precision;
alter table rounds add column answer_lng double precision;
alter table rounds add column answer_year integer;
alter table rounds add column answer_place_label text;
alter table rounds add column answer_year_label text;
