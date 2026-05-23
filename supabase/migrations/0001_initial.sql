-- CharacterForge initial schema — owner_id is Clerk user_... string (not Supabase Auth).
-- App enforces ownership via service_role + Clerk session checks in server actions.

create table if not exists characters (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null,
  owner_id        text not null,
  visibility      text not null default 'private'
    check (visibility in ('private','unlisted','public')),
  data            jsonb not null default '{}',
  cover_image_url text,
  gallery         text[] not null default '{}',
  forked_from     uuid references characters (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index if not exists characters_slug_key on characters (slug);

create index if not exists characters_owner_id_idx on characters (owner_id);

create table if not exists chat_sessions (
  id           uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  messages     jsonb not null default '[]',
  updated_at   timestamptz not null default now()
);

create index if not exists chat_sessions_character_id_idx on chat_sessions (character_id);

alter table characters enable row level security;
alter table chat_sessions enable row level security;

-- Anonymous: read shared characters only (future anon Supabase client).
create policy "characters_public_read"
  on characters
  for select
  using (visibility in ('public', 'unlisted'));

-- Block direct anon access to chat session rows (server uses service_role).
create policy "chat_sessions_no_anon"
  on chat_sessions
  for all
  using (false)
  with check (false);

comment on table characters is 'Profile json in data; owner_id = Clerk userId';
comment on column characters.data is 'CharacterData JSON (see src/lib/character/schema.ts)';
