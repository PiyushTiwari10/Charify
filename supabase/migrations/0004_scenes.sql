-- Scenes: two or three of the owner's characters talking to each other.
-- Same owner_id pattern as `characters` (Clerk userId, text). Service-role only.

create table if not exists scenes (
  id           uuid primary key default gen_random_uuid(),
  owner_id     text not null,
  title        text not null default 'Untitled scene',
  situation    text,
  cast_ids     uuid[] not null,
  messages     jsonb not null default '[]',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists scenes_owner_id_idx on scenes (owner_id);

alter table scenes enable row level security;

create policy "scenes_block_public"
  on scenes
  for all
  to anon
  using (false)
  with check (false);

create policy "scenes_block_authenticated"
  on scenes
  for all
  to authenticated
  using (false)
  with check (false);

comment on table scenes is 'Multi-character conversation; messages is an array of { id, speakerId, text, createdAt }';
