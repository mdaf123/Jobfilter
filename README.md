# Clearlist

A job-search filtering app: connect your inbox (or forward job alert emails),
and a two-tier AI pipeline checks each listing against your profile and
shows you a dashboard of the ones you actually qualify for.

This is a real, deployable project — but several pieces need accounts and
credentials you'll have to set up yourself before it fully works. Follow
this in order.

## 1. Create a Supabase project

1. Go to supabase.com, create a new project.
2. In the SQL Editor, paste the contents of `schema.sql` and run it. This
   creates the tables and row-level security policies.
3. In Project Settings -> API Keys, copy three values: the Project URL, the
   **Publishable key** (`sb_publishable_...`) for `SUPABASE_ANON_KEY`, and a
   **Secret key** (`sb_secret_...`) for `SUPABASE_SERVICE_ROLE_KEY`. If you
   don't have a secret key yet, click "+ New secret key" to create one —
   copy it immediately, since Supabase only shows it once. (Older projects
   may show legacy `anon`/`service_role` keys instead under a "Legacy" tab —
   those work too and map to the same two env vars.)

## 2. Generate an encryption key

OAuth tokens and the API keys you paste into Settings are encrypted before
they're stored. Generate a key:

```
openssl rand -hex 32
```

Save the output as `TOKEN_ENCRYPTION_KEY`.

## 3. Create a Google OAuth client (for the inbox-connection option)

Google has reorganized this part of the Cloud Console into a consolidated
"Google Auth platform" section, but the older "OAuth consent screen" /
"Credentials" naming still shows up in some of Google's own docs — if you
don't see the exact labels below, look for whichever of these your console
shows.

1. Go to console.cloud.google.com and select or create a project.
2. In the left nav, look for **Google Auth platform** (or APIs & Services ->
   OAuth consent screen on older console layouts). Set the user type to
   External, fill in the basic app info, and save.
3. Under **Audience** (or "Test users" on older layouts), add yourself and
   any early testers — Google limits unverified apps to a small list of
   test users until you submit for verification.
4. Under **Clients** (or APIs & Services -> Credentials -> Create
   Credentials -> OAuth client ID on older layouts), create a Web
   application client.
5. Add an authorized redirect URI: `https://YOUR-VERCEL-DOMAIN/api/sources/oauth-callback`
6. Copy the Client ID and Client Secret.

## 4. Set up the forwarding-address path (optional but free)

This uses Cloudflare's Email Routing product (now part of the broader
"Email Service" product), which is free:

1. Add a domain (or subdomain) to Cloudflare.
2. In the Cloudflare dashboard, go to **Compute -> Email Service -> Email
   Routing** and onboard that domain.
3. From inside the `worker/` folder of this project: run `npm install`,
   then `wrangler secret put WEBHOOK_SECRET` (paste the same value you set
   as `EMAIL_WEBHOOK_SECRET` in Vercel), then `wrangler deploy`. Update
   `WEBHOOK_URL` in `worker/wrangler.toml` to your deployed
   `/api/sources/email-webhook` endpoint first.
4. Back in the Cloudflare dashboard's Email Routing section, point your
   catch-all routing rule at the worker you just deployed.
5. Set `FORWARDING_DOMAIN` (in Vercel) to that domain (e.g.
   `mail.yourapp.com`).

If you'd rather skip this for now, the inbox-connection (OAuth) path works
independently — you can launch with just that.

## 5. Deploy to Vercel

1. Push this project to a GitHub repo.
2. Import it in Vercel.
3. Add all the environment variables from `.env.example` in the Vercel
   project settings (Settings -> Environment Variables).
4. Deploy.
5. Open `public/index.html`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY`
   in the `CLEARLIST_CONFIG` block near the top with your real values, and
   redeploy. (The anon key is meant to be public — it's safe in
   client-side code as long as your row-level security policies are in
   place, which `schema.sql` sets up.)

Vercel's cron feature will call `/api/cron/scan-inbox` once a day per
`vercel.json`. Check Vercel's current docs for cron frequency limits on
your plan before relying on this — they do change.

## 6. Add your AI models

This app uses one shared AI configuration for every user, set as environment
variables rather than something each person configures themselves:

```
TIER1_MODEL=...
TIER1_API_KEY=...
TIER2_MODEL=...
TIER2_API_KEY=...
```

For example, free model IDs and keys from build.nvidia.com. Set these in
Vercel's environment variables alongside the others and redeploy. The tier 1
model also does the email parsing (turning a raw job-alert email into
structured listings), so it needs to be set before either listing source
will produce results.

Because every user now shares one key, your usage and rate limits are
pooled across your whole user base rather than per person — worth watching
as you add users, especially on a free tier with a fixed request-per-minute
cap. If you outgrow that, the natural next step is a paid plan or the
"let advanced users bring their own key" option as a future enhancement.

## Try it end to end

1. Sign up, fill out Personal Info.
2. On Listing Sources, either connect your inbox or grab a forwarding
   address and set up the email filter it asks for.
3. For the inbox path, click "Check now" to trigger a scan immediately
   instead of waiting for the daily cron. For the forwarding path, forward
   yourself a real Indeed job alert email and check the dashboard a minute
   or two later.

## What's intentionally simplified

This covers the core flow, but isn't hardened for a large user base:

- Only Google/Gmail is implemented for the inbox-connection path. Outlook
  follows the same OAuth2 pattern via the Microsoft identity platform, but
  isn't built yet — `lib/google.js` is the template to copy.
- The OAuth `state` parameter is base64-encoded but not cryptographically
  signed or time-limited. Fine for a small user base, worth hardening
  (e.g. with a signed JWT) before a public launch.
- The email parser asks the AI model to read the email and extract
  listings, rather than relying on hand-coded HTML selectors, since job
  sites change their templates without notice. This is more durable but
  means parsing quality is only as good as your tier 1 model — watch the
  results and consider a stronger tier 1 model if it's missing listings.
- No retry/backoff on failed model calls, no pagination beyond the first
  20 Gmail results per scan, no rate limiting on the API routes, and no
  password reset / email change flows wired into the Account page yet
  (Supabase Auth supports these — they just need UI hooked up).
- Account deletion in the UI is a placeholder; deleting a user needs a
  server-side call using the Supabase admin client, which isn't built yet.
