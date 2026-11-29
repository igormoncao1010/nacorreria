create table if not exists correria.login_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text not null,
  password_hash text not null
);
create table if not exists correria.login_sessions (
  token_hash text primary key,
  account_id uuid not null references correria.login_accounts(id) on delete cascade,
  expires_at bigint not null
);
create index if not exists correria_login_session_account on correria.login_sessions(account_id);
create table if not exists correria.login_attempts (
  email text primary key,
  failures integer not null default 0,
  reset_at bigint not null
);
alter table correria.players add column if not exists account_id uuid unique references correria.login_accounts(id);
alter table correria.login_accounts enable row level security;
alter table correria.login_sessions enable row level security;
alter table correria.login_attempts enable row level security;
grant all on correria.login_accounts,correria.login_sessions,correria.login_attempts to service_role;
