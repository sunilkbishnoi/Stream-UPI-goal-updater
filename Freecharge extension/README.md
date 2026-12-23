# Freecharge Transaction Sync

Chrome extension that copies selected Freecharge transaction rows into the streamer's Supabase project after an explicit sync.

This folder is `Freecharge extension/`. Load that folder unpacked. Do not use a path named `extension/`.

## Which project receives data

The default backend is Supabase project `xwkkfzjxhsyotabzbeow` in `ap-south-1`:

- URL: `https://xwkkfzjxhsyotabzbeow.supabase.co`
- Sync function: `https://xwkkfzjxhsyotabzbeow.supabase.co/functions/v1/sync-freecharge`

The deleted project `tbgqyxhgkhtirxuccipd` and the older project `ukztixhjtgewjmkpulgp` are not used by this extension.

The popup lets you change the Supabase URL and publishable key. Data goes to whichever project those settings name.

## What you need

- A streamer account on the same Supabase project, signed in with email and password
- The project's **publishable** key (the public anon/publishable key). Do not paste a service-role key into this extension
- The unpacked `Freecharge extension` folder, or `Freecharge-extension.zip` rebuilt from that folder

## Load the extension

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer Mode**
3. Click **Load unpacked**
4. Select the `Freecharge extension` folder from this repository

If you downloaded the ZIP, extract it first and select the extracted `Freecharge extension` folder.

## Sign in and sync

1. Click the extension icon
2. Paste the project publishable key and save project settings
3. Sign in with the streamer email and password
4. Open [https://www.freecharge.in/transactions-history](https://www.freecharge.in/transactions-history) while logged in to Freecharge
5. Click **Sync Current Page**

Sync runs only after that explicit click. The extension does not reload the Freecharge page and does not sync on a timer.

The content script reads transaction ID, name, date, status, and amount from the visible history page. It keeps the observed status. Rows without a stable transaction ID are skipped.

The popup sends:

- `Authorization: Bearer <streamer access token>`
- `apikey: <publishable key>`

to `sync-freecharge`. Transaction IDs are remembered only after a successful sync, so a failed request can be retried.

## Self-hosting a different Supabase project

1. Deploy this repository's `sync-freecharge` function and database migrations to your project
2. In the extension popup, save your `https://<project-ref>.supabase.co` URL and publishable key
3. Sign in with a user from that project

The extension never needs the service-role key.

## Tests

From the repository root, after installing Vitest locally:

```bash
npx vitest run --config "Freecharge extension/vitest.config.js"
```

Run that command from the `Freecharge extension` directory if the config include path does not resolve from the root:

```bash
cd "Freecharge extension"
npx vitest run --config vitest.config.js
```
