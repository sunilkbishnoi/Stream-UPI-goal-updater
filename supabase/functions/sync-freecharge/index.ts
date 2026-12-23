import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.87.0'
import {
  MAX_BODY_BYTES,
  classifyInsertResult,
  corsHeadersForOrigin,
  emptyCounts,
  isAllowedOrigin,
  parseAllowedOrigins,
  validateTransactionsPayload,
} from './sync_logic.ts'

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  const allowedOrigins = parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS') ?? undefined)
  const corsHeaders = corsHeadersForOrigin(origin, allowedOrigins)

  if (req.method === 'OPTIONS') {
    if (origin && !isAllowedOrigin(origin, allowedOrigins)) {
      return new Response(null, { status: 403, headers: { Vary: 'Origin' } })
    }
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405, corsHeaders)
  }

  if (origin && !isAllowedOrigin(origin, allowedOrigins)) {
    return jsonResponse({ success: false, error: 'Origin not allowed' }, 403, corsHeaders)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const publishableKey = Deno.env.get('SUPABASE_ANON_KEY')
    if (!supabaseUrl || !publishableKey) {
      console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY')
      return jsonResponse({ success: false, error: 'Request failed' }, 500, corsHeaders)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders)
    }

    const contentLength = req.headers.get('Content-Length')
    if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
      return jsonResponse({ success: false, error: 'Payload too large' }, 413, corsHeaders)
    }

    const rawBody = await req.text()
    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse({ success: false, error: 'Payload too large' }, 413, corsHeaders)
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(rawBody)
    } catch {
      return jsonResponse({ success: false, error: 'Invalid transactions data' }, 400, corsHeaders)
    }

    const validated = validateTransactionsPayload(parsed)
    if (!validated.ok) {
      return jsonResponse({ success: false, error: validated.error }, 400, corsHeaders)
    }

    // User-scoped client: publishable key plus the caller's bearer token.
    // The service role is not used.
    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
      return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders)
    }

    const ownerId = userData.user.id
    const counts = emptyCounts()

    for (const tx of validated.transactions) {
      const { error } = await supabase
        .from('freecharge_transactions')
        .insert({
          owner_id: ownerId,
          transaction_id: tx.transactionId,
          name: tx.name,
          date: tx.date,
          status: tx.status,
          amount: tx.amount,
        })

      const outcome = classifyInsertResult(error?.code)
      if (outcome === 'inserted') {
        counts.inserted++
      } else if (outcome === 'skipped') {
        counts.skipped++
      } else {
        console.error('Insert failed', error?.code ?? 'unknown')
        return jsonResponse({ success: false, error: 'Request failed' }, 500, corsHeaders)
      }
    }

    console.log(
      `Synced for owner: ${counts.inserted} inserted, ${counts.updated} updated, ${counts.skipped} skipped`,
    )

    return jsonResponse({
      success: true,
      inserted: counts.inserted,
      updated: counts.updated,
      skipped: counts.skipped,
    }, 200, corsHeaders)
  } catch (error) {
    console.error('sync-freecharge failed', error instanceof Error ? error.name : 'unknown')
    return jsonResponse({ success: false, error: 'Request failed' }, 500, corsHeaders)
  }
})
