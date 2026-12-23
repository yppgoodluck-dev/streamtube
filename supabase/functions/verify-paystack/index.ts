import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
})

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

    const authorization = req.headers.get('Authorization') || ''
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!token) return json({ error: 'Sign in before verifying a payment.' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY')
    // SUPABASE_ANON_KEY is injected by Supabase but isn't required here: auth is
    // checked with the admin client and the user's explicit bearer token.
    if (!supabaseUrl || !serviceRoleKey || !paystackSecretKey) {
      throw new Error('Payment verification is missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or PAYSTACK_SECRET_KEY.')
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: authData, error: authError } = await adminClient.auth.getUser(token)
    const user = authData?.user
    if (authError || !user) return json({ error: authError?.message || 'Your session is invalid or expired.' }, 401)

    let body: { reference?: unknown }
    try {
      body = await req.json()
    } catch {
      return json({ error: 'A payment reference is required.' }, 400)
    }
    const reference = typeof body.reference === 'string' ? body.reference.trim() : ''
    if (!reference || reference.length > 120) return json({ error: 'A valid payment reference is required.' }, 400)

    const verification = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${paystackSecretKey}`, Accept: 'application/json' },
    })
    const paystackResult = await verification.json().catch(() => ({}))
    if (!verification.ok) return json({ error: paystackResult?.message || 'Paystack could not verify this transaction.' }, 502)
    const transaction = paystackResult?.data
    if (paystackResult?.status !== true || transaction?.status !== 'success') {
      return json({ error: 'Payment is not successful.' }, 402)
    }
    if (transaction.reference !== reference || transaction.amount !== 250000 || transaction.currency !== 'NGN') {
      return json({ error: 'The verified transaction does not match the StreamTube Premium price.' }, 400)
    }
    if (transaction.metadata?.user_id !== user.id || transaction.metadata?.product !== 'streamtube_premium') {
      return json({ error: 'This payment was not created for your StreamTube Premium account.' }, 403)
    }

    const { data: existing, error: existingError } = await adminClient.from('payments')
      .select('id,user_id,amount,currency,status').eq('reference', reference).maybeSingle()
    if (existingError) return json({ error: existingError.message }, 500)
    if (existing && existing.user_id !== user.id) {
      return json({ error: 'This payment reference is already linked to another account.' }, 409)
    }

    if (!existing) {
      const { error: insertError } = await adminClient.from('payments').insert({
        user_id: user.id,
        reference,
        amount: transaction.amount,
        currency: transaction.currency,
        status: 'success',
      })
      if (insertError) return json({ error: insertError.message }, 500)
    }

    const { data: updatedProfile, error: profileError } = await adminClient.from('profiles')
      .update({ is_premium: true, updated_at: new Date().toISOString() })
      .eq('id', user.id).select('id,is_premium').maybeSingle()
    if (profileError) return json({ error: profileError.message }, 500)
    if (!updatedProfile) return json({ error: 'Payment verified, but no profile exists for this account.' }, 404)

    return json({ verified: true, premium: true, reference })
  } catch (err) {
    console.error(err)
    const message = err instanceof Error ? err.message : String(err)
    return json({ error: message || 'Payment verification failed unexpectedly.' }, 500)
  }
})
