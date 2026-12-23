import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(
  resolve(__dirname, '../migrations/20261223103000_owner_scoped_rls_and_overlay.sql'),
  'utf8',
)
const original = readFileSync(
  resolve(__dirname, '../migrations/20251208230721_7c74eae5-e7f5-4545-8715-f719a5846493.sql'),
  'utf8',
)
const fn = readFileSync(
  resolve(__dirname, '../functions/sync-freecharge/index.ts'),
  'utf8',
)
const config = readFileSync(resolve(__dirname, '../config.toml'), 'utf8')

describe('owner-scoped migration', () => {
  it('does not rewrite the original public policies in place', () => {
    expect(original).toContain('Allow public read access')
    expect(original).toContain('Allow public insert access')
  })

  it('drops public policies and scopes rows to the authenticated owner', () => {
    expect(migration).toContain('DROP POLICY IF EXISTS "Allow public read access"')
    expect(migration).toContain('DROP POLICY IF EXISTS "Allow public insert access"')
    expect(migration).toContain('owner_id = auth.uid()')
    expect(migration).toContain('FOR SELECT')
    expect(migration).toContain('FOR INSERT')
    expect(migration).toContain('FOR UPDATE')
    expect(migration).toContain('FOR DELETE')
    expect(migration).toContain('REVOKE ALL ON TABLE public.freecharge_transactions FROM anon')
  })

  it('keeps realtime owner-scoped through RLS rather than public select', () => {
    expect(migration).toContain('REPLICA IDENTITY FULL')
    expect(migration).toContain('Owners can read own transactions')
  })

  it('adds overlay state and a token lookup that returns only public fields', () => {
    expect(migration).toContain('CREATE TABLE IF NOT EXISTS public.overlay_public_state')
    expect(migration).toContain('overlay_token uuid UNIQUE NOT NULL')
    expect(migration).toContain('CREATE OR REPLACE FUNCTION public.get_overlay_state(p_token uuid)')
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.get_overlay_state(uuid) TO anon, authenticated')
    expect(migration).toContain('REVOKE ALL ON TABLE public.overlay_public_state FROM anon')
    const overlayFn = migration.slice(migration.indexOf('CREATE OR REPLACE FUNCTION public.get_overlay_state'))
    expect(overlayFn).toContain('SELECT s.goal, s.current, s.upi_id')
    expect(overlayFn).not.toContain('s.owner_id')
    expect(overlayFn).not.toContain('overlay_token,')
  })
})

describe('sync function contract', () => {
  it('requires JWT verification and does not use the service role', () => {
    expect(config).toContain('verify_jwt = true')
    expect(fn).toContain('SUPABASE_ANON_KEY')
    expect(fn).not.toContain('SUPABASE_SERVICE_ROLE_KEY')
    expect(fn).toContain('https://esm.sh/@supabase/supabase-js@2.87.0')
    expect(fn).not.toContain('@supabase/supabase-js@2\'')
  })

  it('inserts owned rows and does not upsert', () => {
    expect(fn).toContain('.insert(')
    expect(fn).not.toContain('.upsert(')
    expect(fn).toContain('updated: counts.updated')
  })
})
