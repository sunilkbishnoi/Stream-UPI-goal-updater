# Stream-UPI-Goal-Updater

A tool for streamers to track donation goals from Freecharge UPI payments, view transaction history, and show OBS overlays.

Created by **[Sunil Bishnoi](https://github.com/sunilkbishnoi)**.

This repository is licensed under the Apache License 2.0. See [LICENSE](LICENSE).

---

## Overview

Stream-UPI-Goal-Updater has two parts:

1. **Website** — a Vite + React app. The dashboard requires streamer sign-in. OBS overlay pages stay public through an overlay token.
2. **Freecharge Browser Extension** — after the streamer signs in and clicks **Sync Current Page**, it reads the Freecharge transactions page and posts rows to the authenticated sync function.

`https://upigoalupdate.vercel.app` is serving the remediated app again. The public pages render, but the backend is not usable yet: Supabase project `tbgqyxhgkhtirxuccipd` currently does not resolve in public DNS, and `VITE_SUPABASE_PUBLISHABLE_KEY` is still unset on Vercel. Until both public env vars are present and that project answers, the site shows that the backend is not configured or unavailable. It does not fall back to the older project `ukztixhjtgewjmkpulgp`.

Public routes:

| Feature | URL |
| --- | --- |
| Dashboard (sign-in required) | `https://upigoalupdate.vercel.app/` |
| Sign in | `https://upigoalupdate.vercel.app/login` |
| Privacy notice | `https://upigoalupdate.vercel.app/privacy` |
| QR / donation overlay | `https://upigoalupdate.vercel.app/qr?overlay=<overlay_token>` |
| Goal overlay | `https://upigoalupdate.vercel.app/top-donors?overlay=<overlay_token>` |

---

## Access model

- The streamer signs in with Supabase Auth email and password. No account is hardcoded.
- The dashboard `/` requires that signed-in streamer.
- `sync-freecharge` requires the streamer's Supabase access token (`Authorization: Bearer <token>` and `apikey: <publishable key>`). JWT verification is on. The function uses a user-scoped client and does not use the service role.
- `freecharge_transactions` rows belong to `owner_id`. Only the authenticated owner can read or write those rows.
- Overlay pages `/qr` and `/top-donors` stay usable without a dashboard login. They read `?overlay=<overlay_token>` and call `get_overlay_state`, which returns only goal, current total, and the public UPI ID. They do not show payer names, transaction IDs, or individual payment rows.
- The signed-in dashboard creates or reuses the owner's overlay token and publishes goal, current total, and UPI ID to `overlay_public_state`.
- The extension signs in with the same streamer account and syncs only after **Sync Current Page**. It does not reload the Freecharge page on a timer.

The unpacked extension, rebuilt `Freecharge-extension.zip`, and `supabase/config.toml` use Supabase project `tbgqyxhgkhtirxuccipd`. Do not use an older ZIP that posted to `ukztixhjtgewjmkpulgp`.

---

## Environment variables

The site needs these **public** Vite variables at build time. Names only are listed here. Do not commit values.

| Name | Where it is used |
| --- | --- |
| `VITE_SUPABASE_URL` | Browser Supabase client URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser Supabase publishable key |

Copy `.env.example` to `.env` for local development. Never put a Supabase service-role key in a `VITE_` variable.

Vercel project environment variables are a **manual** hosting setting. This repository does not change Vercel. `VITE_SUPABASE_URL` is currently set to `https://tbgqyxhgkhtirxuccipd.supabase.co`. `VITE_SUPABASE_PUBLISHABLE_KEY` is still unset. Keep the service role only in the Supabase function environment. Do not commit either public value.

---

## Local development

`package-lock.json` is the authoritative lockfile. Use npm in CI and for reproducible installs. `bun.lockb` is regenerated from the same `package.json` when Bun is available.

```bash
npm ci
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Other scripts:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

`vercel.json` adds the SPA fallback for `/qr` and `/top-donors` and the security headers used by a Vercel deployment. It also deletes Vercel's default `Access-Control-Allow-Origin: *` header so static responses stay same-origin. The app loads its own scripts, styles, and fonts from the same origin, so that change does not require a cross-origin CORS policy.

Vercel preview deployments inject `https://vercel.live/_next-live/feedback/feedback.js`. The Content-Security-Policy keeps `script-src 'self'`, so that preview toolbar script is blocked. That injection is not required for the app. Do not weaken CSP to allow the preview toolbar.

---

## Extension

Load the reviewed unpacked folder `Freecharge extension/` with Chrome **Load unpacked**, or install the rebuilt `Freecharge-extension.zip` from this repository.

1. Open the extension popup and save the project URL and publishable key.
2. Sign in with the same streamer email and password used on the dashboard.
3. Open the Freecharge transactions page.
4. Click **Sync Current Page**. Sync does not start on a timer and does not reload the payment page.

The default project is `tbgqyxhgkhtirxuccipd`. The publishable key is entered in the popup and is not committed.

---

## Manual actions outside this repository

These items cannot be completed by a source change alone:

1. **Rotate the historical Supabase publishable key** if project `tbgqyxhgkhtirxuccipd` is still in use. Older GitHub commits reachable by SHA still contain a `.env` with `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_URL`. Current `main` does not contain `.env`. Git history was not rewritten.
2. **Keep the public production deployment** at `https://upigoalupdate.vercel.app` only with the remediated access model. The site can render without a working backend, but sign-in, sync, and overlays need a reachable Supabase project.
3. **Restore DNS and set the publishable key** for project `tbgqyxhgkhtirxuccipd`. That hostname currently does not resolve in public DNS, and `VITE_SUPABASE_PUBLISHABLE_KEY` is still unset on Vercel. Do not switch the app to `ukztixhjtgewjmkpulgp`. Do not commit the key.
4. **Protect `main`** with a ruleset that restricts deletions, blocks force pushes, and requires a pull request before merging. Required approving reviews can be 0. Also require the CI checks if desired.
5. **Enable Dependabot alerts and Dependabot security updates** in GitHub repository settings. `security_and_analysis.dependabot_security_updates` is currently disabled.
6. **Apply the Supabase migration and redeploy `sync-freecharge`** on a non-production project first. This repository does not apply migrations to a live project.
7. **Create the streamer Auth user** in Supabase. Legacy donation rows with no owner stay inaccessible until an owner is assigned.
8. **Set `ALLOWED_ORIGINS`** on the function if the restored site origin is not already allowed. Chrome extension origins are accepted by pattern.

---

## Author

**Sunil Bishnoi**  
GitHub: [https://github.com/sunilkbishnoi](https://github.com/sunilkbishnoi)
