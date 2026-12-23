import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0'

type SendSmsHookPayload = {
  user?: { phone?: string | null }
  sms?: { otp?: string | number | null }
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 })
    }

    const payload = await req.text()
    const hookSecret = Deno.env.get('SEND_SMS_HOOK_SECRET')
    if (!hookSecret) {
      return Response.json({ error: 'SEND_SMS_HOOK_SECRET is not configured.' }, { status: 500 })
    }
    const webhook = new Webhook(hookSecret.replace('v1,whsec_', ''))
    const { user, sms } = webhook.verify(payload, Object.fromEntries(req.headers)) as SendSmsHookPayload
    const phone = user?.phone
    const otp = sms?.otp
    const apiKey = Deno.env.get('TERMII_API_KEY')

    if (!phone || !otp) {
      return Response.json({ error: 'The Auth Hook payload must include user.phone and sms.otp.' }, { status: 400 })
    }
    if (!apiKey) {
      return Response.json({ error: 'TERMII_API_KEY is not configured.' }, { status: 500 })
    }

    const to = phone.replace(/^\+/, '')
    const response = await fetch('https://api.ng.termii.com/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        from: Deno.env.get('TERMII_SENDER_ID') || 'talert',
        sms: `Your StreamTube verification code is ${otp}. Valid for 5 minutes.`,
        type: 'plain',
        channel: 'generic',
        api_key: apiKey,
      }),
    })

    const raw = await response.text()
    let result: unknown = raw
    try { result = raw ? JSON.parse(raw) : {} } catch { /* Preserve non-JSON provider details. */ }

    if (!response.ok) {
      return Response.json({ error: 'Termii rejected the SMS request.', status: response.status, details: result }, { status: 502 })
    }
    return Response.json({})
  } catch (err) {
    console.error('send-sms-termii failed:', err)
    return Response.json({ error: err instanceof Error ? err.message : 'Unexpected SMS hook error.' }, { status: 500 })
  }
})
