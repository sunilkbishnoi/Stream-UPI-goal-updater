-- Owner-scoped access for donation rows, plus a public overlay lookup.
-- Existing migrations are left unchanged. Apply this after them.
-- Do not apply this file to a live project from an automated agent.

-- ---------------------------------------------------------------------------
-- freecharge_transactions: owner column, per-owner uniqueness, validation
-- ---------------------------------------------------------------------------

ALTER TABLE public.freecharge_transactions
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users (id) ON DELETE CASCADE;

-- Global transaction_id uniqueness would let one streamer block another's ID
-- and would make a cross-owner conflict look like an overwrite opportunity.
ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_transaction_id_key;

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_owner_transaction_id_key;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_owner_transaction_id_key
  UNIQUE (owner_id, transaction_id);

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_amount_range;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_amount_range
  CHECK (amount > 0 AND amount <= 1000000);

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_transaction_id_len;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_transaction_id_len
  CHECK (char_length(transaction_id) BETWEEN 1 AND 128);

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_name_len;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_name_len
  CHECK (char_length(name) BETWEEN 1 AND 200);

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_date_len;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_date_len
  CHECK (char_length(date) BETWEEN 1 AND 64);

ALTER TABLE public.freecharge_transactions
  DROP CONSTRAINT IF EXISTS freecharge_transactions_status_len;

ALTER TABLE public.freecharge_transactions
  ADD CONSTRAINT freecharge_transactions_status_len
  CHECK (char_length(status) BETWEEN 1 AND 32);

CREATE INDEX IF NOT EXISTS freecharge_transactions_owner_id_idx
  ON public.freecharge_transactions (owner_id);

-- Legacy rows with a null owner stay stored and inaccessible to anon and to
-- authenticated callers, because owner policies require owner_id = auth.uid().

CREATE OR REPLACE FUNCTION public.enforce_freecharge_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.owner_id := auth.uid();
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.owner_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'not allowed';
    END IF;
    NEW.owner_id := OLD.owner_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS freecharge_transactions_enforce_owner ON public.freecharge_transactions;

CREATE TRIGGER freecharge_transactions_enforce_owner
  BEFORE INSERT OR UPDATE ON public.freecharge_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_freecharge_owner();

DROP POLICY IF EXISTS "Allow public read access" ON public.freecharge_transactions;
DROP POLICY IF EXISTS "Allow public insert access" ON public.freecharge_transactions;
DROP POLICY IF EXISTS "Owners can read own transactions" ON public.freecharge_transactions;
DROP POLICY IF EXISTS "Owners can insert own transactions" ON public.freecharge_transactions;
DROP POLICY IF EXISTS "Owners can update own transactions" ON public.freecharge_transactions;
DROP POLICY IF EXISTS "Owners can delete own transactions" ON public.freecharge_transactions;

CREATE POLICY "Owners can read own transactions"
  ON public.freecharge_transactions
  FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Owners can insert own transactions"
  ON public.freecharge_transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update own transactions"
  ON public.freecharge_transactions
  FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can delete own transactions"
  ON public.freecharge_transactions
  FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

REVOKE ALL ON TABLE public.freecharge_transactions FROM PUBLIC;
REVOKE ALL ON TABLE public.freecharge_transactions FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.freecharge_transactions TO authenticated;

-- Realtime stays enabled. Postgres Changes are filtered by the SELECT policy,
-- so anonymous callers do not receive row payloads. Replica identity is full
-- so owner-scoped updates and deletes can be authorized.
ALTER TABLE public.freecharge_transactions REPLICA IDENTITY FULL;

-- ---------------------------------------------------------------------------
-- overlay_public_state: owner-writable, not anonymously listable
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.overlay_public_state (
  owner_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  overlay_token uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  goal numeric NOT NULL DEFAULT 0,
  current numeric NOT NULL DEFAULT 0,
  upi_id text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT overlay_public_state_goal_nonnegative CHECK (goal >= 0),
  CONSTRAINT overlay_public_state_current_nonnegative CHECK (current >= 0),
  CONSTRAINT overlay_public_state_upi_id_len CHECK (upi_id IS NULL OR char_length(upi_id) BETWEEN 1 AND 256)
);

ALTER TABLE public.overlay_public_state ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.enforce_overlay_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.owner_id := auth.uid();
    IF NEW.overlay_token IS NULL THEN
      NEW.overlay_token := gen_random_uuid();
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.owner_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'not allowed';
    END IF;
    NEW.owner_id := OLD.owner_id;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS overlay_public_state_enforce_owner ON public.overlay_public_state;

CREATE TRIGGER overlay_public_state_enforce_owner
  BEFORE INSERT OR UPDATE ON public.overlay_public_state
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_overlay_owner();

DROP POLICY IF EXISTS "Owners can read own overlay state" ON public.overlay_public_state;
DROP POLICY IF EXISTS "Owners can insert own overlay state" ON public.overlay_public_state;
DROP POLICY IF EXISTS "Owners can update own overlay state" ON public.overlay_public_state;
DROP POLICY IF EXISTS "Owners can delete own overlay state" ON public.overlay_public_state;

CREATE POLICY "Owners can read own overlay state"
  ON public.overlay_public_state
  FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Owners can insert own overlay state"
  ON public.overlay_public_state
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update own overlay state"
  ON public.overlay_public_state
  FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can delete own overlay state"
  ON public.overlay_public_state
  FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

REVOKE ALL ON TABLE public.overlay_public_state FROM PUBLIC;
REVOKE ALL ON TABLE public.overlay_public_state FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.overlay_public_state TO authenticated;

-- Public overlays look up one token. The function returns no owner id, token,
-- payer name, or transaction row.
CREATE OR REPLACE FUNCTION public.get_overlay_state(p_token uuid)
RETURNS TABLE (
  goal numeric,
  current numeric,
  upi_id text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.goal, s.current, s.upi_id
  FROM public.overlay_public_state AS s
  WHERE s.overlay_token = p_token;
$$;

REVOKE ALL ON FUNCTION public.get_overlay_state(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_overlay_state(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.enforce_freecharge_owner() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_overlay_owner() FROM PUBLIC;
