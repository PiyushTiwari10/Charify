# Charify — dev notes

## Supabase + Clerk (Sprint 3)

- **Ownership:** `characters.owner_id` stores the Clerk `userId` string (`user_...`).
- **Server access:** `src/lib/supabase/service.ts` uses the **service role** key. It bypasses RLS, so **every** query/mutation from server actions must filter by `owner_id` after `auth()` from Clerk.
- **RLS:** Migraton `0001_initial.sql` adds a public read policy for `visibility in ('public','unlisted')` for a future anon Supabase client. Until then, public pages can use the same service client with explicit visibility filters.
- **Recommended later:** [Clerk Supabase integration](https://clerk.com/docs/integrations/databases/supabase) to pass a JWT into Supabase and use `auth.jwt()->>'sub'` in RLS instead of service role for user-scoped queries.

Run the SQL file in the Supabase SQL editor (or Supabase CLI) before relying on library CRUD locally.
