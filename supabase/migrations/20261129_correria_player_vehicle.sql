alter table correria.players
  add column if not exists vehicle text not null default 'bicycle';
