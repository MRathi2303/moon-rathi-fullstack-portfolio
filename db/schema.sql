create table if not exists admins (
  id bigserial primary key,
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_sessions (
  id uuid primary key,
  admin_id bigint not null references admins(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists admin_sessions_token_hash_idx on admin_sessions(token_hash);
create index if not exists admin_sessions_expires_idx on admin_sessions(expires_at);

create table if not exists site_content (
  id text primary key,
  html text not null,
  updated_at timestamptz not null default now()
);

create table if not exists profile (
  id integer primary key default 1,
  resume_url text not null default '#',
  resume_filename text not null default 'Moon_Rathi_Resume.pdf',
  updated_at timestamptz not null default now(),
  constraint profile_singleton check (id = 1)
);

create table if not exists projects (
  id bigserial primary key,
  name text not null,
  description text not null,
  url text not null default '#',
  live_url text,
  technologies text[] not null default '{}',
  featured boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists certificates (
  id bigserial primary key,
  name text not null,
  issuer text not null,
  issued_on date,
  credential_id text,
  credential_url text,
  icon text not null default '📜',
  file_url text,
  file_filename text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists contact_messages (
  id bigserial primary key,
  name text,
  email text,
  message text not null,
  status text not null default 'new' check (status in ('new','read','archived')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists contact_messages_status_idx on contact_messages(status);

create table if not exists media_files (
  id uuid primary key,
  original_name text not null,
  storage_key text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  sha256 text not null,
  data bytea,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id bigserial primary key,
  admin_id bigint references admins(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on audit_logs(created_at desc);

-- Safe upgrades for installations created by the original starter project.
alter table projects add column if not exists live_url text;
alter table projects add column if not exists technologies text[] not null default '{}';
alter table projects add column if not exists featured boolean not null default false;
alter table projects add column if not exists created_at timestamptz not null default now();
alter table projects add column if not exists updated_at timestamptz not null default now();
alter table certificates add column if not exists file_url text;
alter table certificates add column if not exists file_filename text;
alter table certificates add column if not exists created_at timestamptz not null default now();
alter table certificates add column if not exists updated_at timestamptz not null default now();
alter table contact_messages add column if not exists status text not null default 'new';
alter table contact_messages add column if not exists read_at timestamptz;
alter table media_files add column if not exists data bytea;
