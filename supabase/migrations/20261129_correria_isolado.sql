-- Dados do jogo isolados das tabelas da aplicação Pulso.
create schema if not exists correria;
revoke all on schema correria from public, anon, authenticated;
grant usage on schema correria to service_role;
alter default privileges in schema correria grant all on tables to service_role;
alter default privileges in schema correria grant usage, select on sequences to service_role;

create table if not exists correria.rooms (
  code text primary key,
  seed text not null,
  created bigint not null
);
create table if not exists correria.players (
  id text primary key,
  room text not null references correria.rooms(code),
  token text not null unique,
  name text not null,
  phone text not null unique,
  x double precision not null default 0,
  z double precision not null default 0,
  angle double precision not null default 0,
  riding boolean not null default false,
  seen bigint not null default 0
);
create index if not exists correria_player_room on correria.players(room, seen);
create table if not exists correria.careers (
  id text primary key references correria.players(id) on delete cascade,
  state jsonb not null
);
create table if not exists correria.receipts (
  id text not null references correria.players(id) on delete cascade,
  nonce text not null,
  message text not null,
  primary key(id, nonce)
);
create table if not exists correria.social_messages (
  id bigint generated always as identity primary key,
  room text not null references correria.rooms(code),
  sender text not null references correria.players(id),
  recipient text references correria.players(id),
  kind text not null,
  body text not null,
  x double precision not null,
  z double precision not null,
  created bigint not null
);
create index if not exists correria_social_room on correria.social_messages(room, id);
create index if not exists correria_social_recipient on correria.social_messages(recipient, id);

alter table correria.rooms enable row level security;
alter table correria.players enable row level security;
alter table correria.careers enable row level security;
alter table correria.receipts enable row level security;
alter table correria.social_messages enable row level security;
grant all on all tables in schema correria to service_role;
grant usage, select on all sequences in schema correria to service_role;

insert into correria.rooms(code,seed,created)
values ('PUBLICO','aurora',(extract(epoch from clock_timestamp())*1000)::bigint)
on conflict (code) do nothing;
