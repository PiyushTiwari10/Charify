-- Scope chat_sessions deny policy to client roles only.
-- Backend uses service_role, which should bypass RLS; this avoids a blanket FOR ALL policy.

drop policy if exists "chat_sessions_no_anon" on chat_sessions;

drop policy if exists "chat_sessions_block_public" on chat_sessions;

create policy "chat_sessions_block_public"
  on chat_sessions
  for all
  to anon
  using (false)
  with check (false);

create policy "chat_sessions_block_authenticated"
  on chat_sessions
  for all
  to authenticated
  using (false)
  with check (false);
