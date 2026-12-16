// Inglés con Leo: libro-download. Entrega el PDF del libro solo a quien pagó en Stripe.
// El PDF vive en el bucket PRIVADO "libros". Ver DEVLOG (29) en el repositorio.
// 9 dic 2026: además registra la compra en public.compras (sin correo: solo su hash sha256), para «Mis compras».
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY') || ''
const LIBRO_PRICE_ID = Deno.env.get('LIBRO_PRICE_ID') || ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

const BUCKET = 'libros'
const FILE = 'Ingles_con_Leo_100_errores_comunes.pdf'

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://inglesconleo.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function sha256(t: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t.trim().toLowerCase())))
  return Array.from(h).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Registro de la compra: si falla, la descarga sigue igual (nunca se le niega el libro a quien pagó).
async function registrarCompra(session: any) {
  try {
    const email = session?.customer_details?.email || session?.customer_email || ''
    await fetch(SUPABASE_URL + '/rest/v1/compras?on_conflict=stripe_session_id', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + SERVICE_ROLE, apikey: SERVICE_ROLE, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({
        producto: 'libro-100-errores', proveedor: 'stripe', stripe_session_id: session.id,
        email_hash: email ? await sha256(email) : null,
        monto: (session.amount_total ?? 0) / 100, moneda: session.currency,
        comprado_at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(),
      }),
    })
  } catch (e) { console.error('libro-download: no se pudo registrar la compra', String(e).slice(0, 200)) }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  if (!STRIPE_SECRET_KEY || !LIBRO_PRICE_ID || !SUPABASE_URL || !SERVICE_ROLE) {
    console.error('libro-download: faltan variables de entorno')
    return json({ error: 'not_configured' }, 500)
  }

  let sessionId = ''
  try {
    const body = await req.json()
    sessionId = String(body?.session_id || '')
  } catch (_) {
    return json({ error: 'bad_request' }, 400)
  }
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(sessionId)) {
    return json({ error: 'bad_session' }, 400)
  }

  const sres = await fetch(
    'https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sessionId) + '?expand[]=line_items',
    { headers: { Authorization: 'Bearer ' + STRIPE_SECRET_KEY } },
  )
  if (!sres.ok) return json({ error: 'session_not_found' }, 404)
  const session = await sres.json()

  const items: any[] = session?.line_items?.data || []
  const isBook = items.some((li) => li?.price?.id === LIBRO_PRICE_ID)
  if (session?.mode !== 'payment' || session?.payment_status !== 'paid' || !isBook) {
    return json({ error: 'not_paid' }, 402)
  }

  await registrarCompra(session)

  const signRes = await fetch(SUPABASE_URL + '/storage/v1/object/sign/' + BUCKET + '/' + FILE, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + SERVICE_ROLE,
      apikey: SERVICE_ROLE,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn: 600 }),
  })
  if (!signRes.ok) {
    console.error('libro-download: no se pudo firmar', signRes.status)
    return json({ error: 'sign_failed' }, 500)
  }
  const signed = await signRes.json()
  const path: string = signed?.signedURL || ''
  if (!path) return json({ error: 'sign_failed' }, 500)

  const url = SUPABASE_URL + '/storage/v1' + path + '&download=' + encodeURIComponent(FILE)
  return json({ url })
})
