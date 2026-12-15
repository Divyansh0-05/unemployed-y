create table posts (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('why','wall')),
  name text not null check (char_length(name) between 1 and 40),
  body text not null check (char_length(body) between 1 and 280),
  link text check (link is null or link ~* '^https?://'),
  ip_hash text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on posts (kind, created_at desc);
create index on posts (ip_hash, created_at desc);

create table checkins (
  visitor_id uuid primary key,
  created_at timestamptz not null default now()
);

-- no public policies: only the server (secret key) can read or write
alter table posts enable row level security;
alter table checkins enable row level security;
