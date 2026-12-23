# Stream-UPI-Goal-Updater

A tool for streamers to track donation goals from Freecharge UPI payments, view transaction history, and show OBS overlays.

Created by **[Sunil Bishnoi](https://github.com/sunilkbishnoi)**.

This repository is licensed under the Apache License 2.0. See [LICENSE](LICENSE).

---

## Overview

Stream-UPI-Goal-Updater has two parts:

1. **Website** — a Vite + React app for the streamer dashboard and OBS overlay pages
2. **Freecharge Browser Extension** — reads the logged-in Freecharge transactions page and syncs rows to Supabase

The current public alias `https://upigoalupdate.vercel.app` is **not currently serving** this app. Overlay URLs on that host are unavailable until a public deployment is restored. Do not treat the GitHub homepage link as a live site.

Local routes after `npm run dev` or `npm run preview`:

| Feature | Local path |
| --- | --- |
| Dashboard | `/` |
| QR / donation overlay | `/qr` |
| Top donors | `/top-donors` |

---

## Access model

The intended production model is:

- The streamer signs in with Supabase Auth email and password.
- The dashboard requires that signed-in streamer.
- `sync-freecharge` requires the streamer's Supabase access token.
- Overlay pages `/qr` and `/top-donors` stay usable without a dashboard login, and they must not expose payer names, transaction IDs, or individual payment rows.
- The extension signs in with the same streamer account and syncs only after an explicit user action.

The unpacked extension and `supabase/config.toml` use Supabase project `tbgqyxhgkhtirxuccipd`. The ZIP historically linked from this README posted to a different project, `ukztixhjtgewjmkpulgp`. Confirm the installed extension matches the reviewed unpacked source before use.

---

## Environment variables

The site needs these **public** Vite variables at build time. Names only are listed here. Do not commit values.

| Name | Where it is used |
| --- | --- |
| `VITE_SUPABASE_URL` | Browser Supabase client URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser Supabase publishable key |

Copy `.env.example` to `.env` for local development. Never put a Supabase service-role key in a `VITE_` variable.

Vercel project environment variables are a **manual** hosting setting. This repository does not change Vercel. After restoring a deployment, set the two names above in the Vercel project and keep the service role only in the Supabase function environment.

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

`vercel.json` adds the SPA fallback for `/qr` and `/top-donors` and the security headers used by a Vercel deployment.

---

## Extension

Load the reviewed unpacked folder `Freecharge extension/` with Chrome **Load unpacked**. Prefer that folder over an older ZIP until the archive is rebuilt from the same source.

Sync should happen only after an explicit user action. Do not leave a timer reloading the Freecharge transactions page.

---

## Manual actions outside this repository

These items cannot be completed by a source change alone:

1. **Rotate the historical Supabase publishable key** if project `tbgqyxhgkhtirxuccipd` is still in use. Older GitHub commits reachable by SHA still contain a `.env` with `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_URL`. Current `main` does not contain `.env`. Git history was not rewritten.
2. **Restore a public production deployment** only after backend access control is locked down. Then update the GitHub repository homepage, which currently points at `https://upigoalupdate.vercel.app/`.
3. **Set Vercel environment variables** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. This repository does not change Vercel settings.
4. **Protect `main`**, require review, and require the CI checks. This repository adds the workflow and Dependabot config; it does not change GitHub branch protection or other repository settings.
5. **Enable Dependabot alerts and security updates** in GitHub repository settings if they are still disabled.

---

## Author

**Sunil Bishnoi**  
GitHub: [https://github.com/sunilkbishnoi](https://github.com/sunilkbishnoi)
