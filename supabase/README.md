# Supabase backend

This directory holds the database migrations and the `sync-freecharge` Edge Function.

The current Supabase project is `xwkkfzjxhsyotabzbeow` (`https://xwkkfzjxhsyotabzbeow.supabase.co`, region `ap-south-1`). `supabase/config.toml` uses that project id and keeps `verify_jwt = true` for `sync-freecharge`. The deleted project `tbgqyxhgkhtirxuccipd` and the older project `ukztixhjtgewjmkpulgp` are not used.

## Access model

- Streamers sign in with Supabase Auth. There are no hardcoded accounts.
- `freecharge_transactions.owner_id` ties each row to `auth.users`. Row Level Security lets only that owner select, insert, update, or delete the row.
- Anonymous callers cannot read or insert donation rows. Legacy rows with a null `owner_id` stay inaccessible.
- Realtime remains enabled for `freecharge_transactions`. Anonymous clients do not receive row payloads because they have no SELECT policy.
- `sync-freecharge` requires `verify_jwt = true`. The caller sends `Authorization: Bearer <access token>` and `apikey: <publishable key>`. The function uses the publishable key plus that bearer token. It does not use the service role.
- The function accepts POST only, validates the payload, and inserts new rows for the authenticated owner. A duplicate `transaction_id` for that owner is skipped and is not updated.
- CORS allows the configured site origins and Chrome extension origins. It does not use `*`.
- Public overlays read `get_overlay_state(overlay_token)`, which returns only `goal`, `current`, and `upi_id`.

## Apply locally or in a non-production project

Do not apply these migrations to production from an automated change. The owner applies them after review:

```bash
npx supabase db push
npx supabase functions deploy sync-freecharge
```

Set the function secret `ALLOWED_ORIGINS` to a comma-separated list of site origins if the defaults are not enough. Defaults include `http://localhost:8080`, `http://127.0.0.1:8080`, and `https://upigoalupdate.vercel.app`.

The extension must call the function from a Chrome extension origin. A content-script request from `https://www.freecharge.in` is rejected by CORS.

## Existing rows

Rows created before this migration have no owner. They remain in the table and are hidden by RLS. Assigning those rows to a streamer is a manual owner action after the streamer account exists.
