# Running Charify fully free

This guide walks through bringing the whole stack online without paying for a single service. Every dependency below has a permanent free tier that's more than enough for personal use, demos, and even small production projects.

## What you need (and the free tier)

| Concern | Service | Free allowance | Notes |
| --- | --- | --- | --- |
| Auth | **Clerk** | 10,000 MAUs, unlimited orgs | Permanent free dev plan. |
| Database + Storage | **Supabase** | 500 MB DB, 1 GB storage, 50K MAU | Permanent free project, no card. |
| LLM (chat + consistency helper) | **Gemini + 10 free fallbacks** (Groq, OpenRouter, Cerebras, Mistral, GitHub Models, NVIDIA NIM, Cohere, SiliconFlow, OVHcloud, LLM7) | ~1,500 req/day on Gemini alone, multiplied by every extra free key you add | The app auto-cycles through them on rate-limit / quota / 5xx errors. Set as many as you like. |
| Hosting | **Vercel Hobby** | Unlimited static, 100 GB bandwidth | Auto-deploys from GitHub. |
| Local runtime | **Node 20 + pnpm** | n/a | One-time install. |

That's the entire bill: **0 USD / month.**

---

## 1. Clone and install

```bash
git clone <your-fork-url> characterforge
cd characterforge
pnpm install   # or: npm install / yarn / bun
cp .env.example .env.local
```

You'll fill in `.env.local` over the next three steps.

---

## 2. Clerk (auth) — free

1. Sign up at <https://dashboard.clerk.com> (no card).
2. Create an application → choose Email + any social providers you want.
3. Go to **API Keys** in the sidebar.
4. Copy these into `.env.local`:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

The free dev plan covers up to **10,000 monthly active users** indefinitely. The keys above are `_test_` keys; you can stay on them forever for personal use. When you eventually want a production domain, you'll be issued matching `_live_` keys (still free).

---

## 3. Supabase (database) — free

1. Sign up at <https://supabase.com> (GitHub login is fine, no card).
2. Click **New project**, pick a region near you, set a DB password.
3. Wait ~1 minute for provisioning.
4. From **Project Settings → API**, copy:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

5. Run the migrations against your new project. The simplest way:

   - Open **SQL Editor** in the Supabase dashboard.
   - Paste the contents of `supabase/migrations/0001_initial.sql` and run.
   - Repeat for `0003_chat_sessions_rls_roles.sql`.

The free project gives you 500 MB of Postgres, 1 GB of file storage, and 50K MAU. Charify is text-only, so 500 MB fits thousands of characters and chat sessions.

> Note: the service role key bypasses RLS. Keep it in `.env.local` only — never commit it, never expose it to the browser.

---

## 4. LLM providers — all free, all optional except one

The in-character chat and the consistency helper talk to a fallback chain
of free LLMs. The app will try them in order on every request and
automatically retry the next one if it hits a rate limit, quota cap,
or transient 5xx — so a single failing provider can never crash a chat.

**You only need to set up one provider to get started.** Every additional
key you add increases reliability (and free request budget). All of these
have permanent free tiers and don't require a credit card.

### 4.a Google Gemini (primary, recommended)

1. Visit <https://aistudio.google.com/app/apikey>.
2. Sign in with a personal Google account.
3. Click **Create API key** → **Create API key in new project**.
4. Copy the key into `.env.local`:

```bash
GEMINI_API_KEY=AIzaSy...
# Optional — defaults to gemini-2.5-flash.
# GEMINI_MODEL=gemini-2.5-flash
# Optional — rotate across multiple free Google accounts to multiply quota.
# GEMINI_API_KEYS=AIzaSy_second_key,AIzaSy_third_key
```

Free-tier limits (`gemini-2.5-flash`): ~1,500 requests/day, 10 RPM.

> The free tier is **personal use only** under Google's terms. Add a paid
> plan key when you ship commercially — the code doesn't change.

### 4.b Additional free fallbacks (add as many as you like)

For each provider below, paste the API key into `.env.local`. The app
auto-detects which providers are configured and uses them in order.

| Provider | Free allowance | Sign-up | Env vars |
| --- | --- | --- | --- |
| **Groq** | 14,400 req/day, ~30 RPM, ultra-fast LPU | <https://console.groq.com/keys> | `GROQ_API_KEY` (+ optional `GROQ_MODEL`) |
| **Cerebras** | 14,400 req/day, ~2,600 tok/s | <https://cloud.cerebras.ai/> | `CEREBRAS_API_KEY` |
| **OpenRouter** | 200 req/day on any `:free` model | <https://openrouter.ai/keys> | `OPENROUTER_API_KEY` |
| **Mistral** | ~1B tokens/month "Experiment" | <https://console.mistral.ai/api-keys> | `MISTRAL_API_KEY` |
| **GitHub Models** | 50–150 req/day across 45+ models | <https://github.com/marketplace/models> (use a GitHub PAT) | `GITHUB_MODELS_TOKEN` |
| **NVIDIA NIM** | ~40 RPM, no daily cap | <https://build.nvidia.com> | `NVIDIA_NIM_API_KEY` |
| **Cohere** | 1,000 calls/month trial | <https://dashboard.cohere.com/api-keys> | `COHERE_API_KEY` |
| **SiliconFlow** | Free tier + ¥14 signup credits | <https://siliconflow.cn> | `SILICONFLOW_API_KEY` |
| **OVHcloud AI Endpoints** | Anonymous 2 RPM/IP — no signup | <https://endpoints.ai.cloud.ovh.net> | none required, or `OVHCLOUD_API_KEY` |
| **LLM7.io** | Anonymous 30 RPM — no signup | <https://token.llm7.io> for 120 RPM token | none required, or `LLM7_API_KEY` |

OVHcloud and LLM7 are wired up even without a key — they'll act as the
last-resort safety net. Set `LLM_DISABLE_ANONYMOUS_FALLBACKS=1` if you'd
rather fail loudly than ever hit a shared anonymous endpoint.

### 4.c Tuning the fallback order

The default order favors quality + throughput:

```
gemini → groq → cerebras → openrouter → mistral →
githubmodels → nvidia → cohere → siliconflow → ovhcloud → llm7
```

Override it any way you like — anything you omit gets appended in the
default order, so configured providers never silently disappear:

```bash
# Try Groq first (fast), then OpenRouter, then everything else.
LLM_FALLBACK_ORDER=groq,openrouter
```

Each provider lets you pick a specific model with `<PROVIDER>_MODEL`
(e.g. `GROQ_MODEL=llama-3.1-8b-instant`). See `.env.example` for the
full menu.

### 4.d How it behaves at runtime

On every chat request:

1. Provider #1 (Gemini by default) is called.
2. If it fails (HTTP 429, quota exhausted, network error, early stream
   error, etc.), the app logs a warning like
   `[llm-fallback] gemini gemini-2.5-flash failed (...) trying groq llama-3.3-70b-versatile`
   and immediately retries with provider #2.
3. The first successful response is streamed back to the user — they
   never see the failure.
4. Only if **every** configured provider fails does the user see an
   error, with a summary of which providers were tried.

---

## 5. Run it

```bash
pnpm dev
```

Open <http://localhost:3000>. You should be able to:

- Sign up / sign in via Clerk.
- Hit **Build your character**, walk through the wizard.
- Open the chat for any character and talk to them in-character.

If anything 500s, the most common causes are:

- No LLM provider configured at all — set at least `GEMINI_API_KEY` (or any other key from §4.b) and `pnpm dev` restart.
- Wrong Supabase keys or migrations not run (character save fails) — check the Supabase dashboard logs.
- Clerk publishable key on a different domain than what you're loading the app on.
- Every configured LLM provider is rate-limited at once — add another free key from §4.b. Watch your terminal for `[llm-fallback]` warnings to see which providers are degrading.

---

## 6. Deploy free on Vercel

1. Push the repo to GitHub.
2. Go to <https://vercel.com/new>, import the repo.
3. In **Environment Variables**, paste the variables from your `.env.local`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY` (and any other LLM provider keys from §4.b you set up)
4. Deploy.

Vercel's **Hobby** plan is free forever for personal projects: 100 GB bandwidth, unlimited static assets, automatic HTTPS, preview deploys per PR. Combined with the services above, you have a complete production-shape deployment at $0/month.

---

## What's intentionally NOT free (and therefore NOT used)

To keep this guide honest — these were considered and explicitly avoided so the project stays free:

- ❌ **Fish Audio / ElevenLabs / OpenAI TTS** — voice cloning is on the roadmap but not shipped, specifically because all good options cost money. The "Voice cloning — Coming soon" placeholder on the landing page is honest about that.
- ❌ **DashScope / Replicate / paid HF Inference** — same reason.
- ❌ **Paid OpenAI / Anthropic for chat** — the app's chat path is built on the free-tier providers listed in §4 (Gemini + 10 free fallbacks). You can BYO a paid OpenAI/Anthropic key later by adding a provider entry to `src/lib/ai/providers.ts`, but nothing in the shipped app costs money.

When voice support is added later, it'll either ship as an optional, BYO-key feature or run on a local model — never as a hard dependency on a paid SaaS.

---

## TL;DR

```bash
git clone … && cd characterforge && pnpm install
cp .env.example .env.local
# Fill in 5 keys: 2 from Clerk, 2 from Supabase, 1 from Google AI Studio (+ as many extra LLM keys as you want).
pnpm dev
```

Five free dashboards, fifteen minutes, zero dollars.
