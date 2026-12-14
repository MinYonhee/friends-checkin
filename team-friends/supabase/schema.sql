create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  handle_x text unique not null,
  nickname text not null,
  pin_hash text not null,
  role text not null default 'member',              -- 'member' | 'admin'
  has_stationhead boolean not null default false,
  accounts_count integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  checkin_date date not null,                       -- '2026-12-14' .. '2026-12-29'
  period text not null default 'diurna',            -- 'diurna' | 'noturna' | 'dinamica'
  prints_count integer not null default 1,
  accounts_used integer not null default 1,
  sent_official_form boolean not null default false,
  image_path text,
  validation_status text not null default 'pending', -- 'pending' | 'approved' | 'rejected'
  rejection_reason text,
  reviewed_by uuid references members(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_checkins_member_date on checkins (member_id, checkin_date desc);
create index if not exists idx_checkins_status_created on checkins (validation_status, created_at asc);
create index if not exists idx_checkins_period_date on checkins (period, checkin_date desc);

create table if not exists team_config (
  id integer primary key default 1 check (id = 1),
  playlist_diurna_url text default '',
  playlist_noturna_url text default '',
  playlists_updated_at timestamptz,
  official_form_url text default '',
  score_friends integer not null default 50,
  score_slow_dancing integer not null default 53,
  score_updated_at timestamptz not null default now(),
  dynamic_active boolean not null default false,
  dynamic_title text default 'Dinâmica Surpresa na Stationhead',
  dynamic_url text default '',
  dynamic_goal integer not null default 380,
  dynamic_started_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into team_config (id) values (1) on conflict (id) do nothing;

alter table members enable row level security;
alter table checkins enable row level security;
alter table team_config enable row level security;