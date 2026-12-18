// Opens Stripe's payment page for the monthly saving plan, at the price the admin set (cfg/billing).
// Paste this whole file into a new Supabase Edge Function named "create-checkout".

// Shared helpers for the three payment functions.
import Stripe from 'npm:stripe@18';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { httpClient: Stripe.createFetchHttpClient() });
// The service key is set by Supabase itself. It can write subs/<id>, which students cannot.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Who is calling: checked against Supabase's own sign-in, never taken from the request body.
async function caller(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data } = await admin.auth.getUser(token);
  return data.user ?? null;
}

// Only send people back to the site itself. SITE_URL is your address, such as https://claimtopass.com
function backUrl(req: Request, asked: unknown) {
  const site = (Deno.env.get('SITE_URL') ?? req.headers.get('origin') ?? '').replace(/\/+$/, '');
  const a = typeof asked === 'string' ? asked : '';
  if (site.startsWith('https://') || site.startsWith('http://localhost')) {
    return a.startsWith(site) ? a.split('#')[0].split('?')[0] : site + '/';
  }
  throw new Error('Set SITE_URL for the payment functions.');
}

async function getDoc(path: string) {
  const { data } = await admin.from('docs').select('data').eq('path', path).maybeSingle();
  return (data?.data ?? null) as Record<string, any> | null;
}
async function setSub(uid: string, v: Record<string, unknown>) {
  const { error } = await admin.from('docs').upsert({ path: 'subs/' + uid, coll: 'subs', id: uid, data: v }, { onConflict: 'path' });
  if (error) throw error;
}


Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const user = await caller(req);
    if (!user) return json({ error: 'Sign in first.' }, 401);
    const body = await req.json().catch(() => ({}));
    const back = backUrl(req, body.back);
    const bill = { on: true, price: 5, cur: 'usd', max: 10, ...(await getDoc('cfg/billing')) };
    const cents = Math.round(Number(bill.price) * 100);
    if (!(cents >= 50)) return json({ error: 'The plan price is not set.' }, 400);
    const sub = await getDoc('subs/' + user.id);
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: String(bill.cur || 'usd').toLowerCase(),
          unit_amount: cents,
          recurring: { interval: 'month' },
          product_data: { name: 'Claim to Pass: saved projects', description: `Save up to ${bill.max} Other exams projects` },
        },
      }],
      client_reference_id: user.id,
      ...(sub?.customer ? { customer: sub.customer } : { customer_email: user.email }),
      subscription_data: { metadata: { uid: user.id } },
      metadata: { uid: user.id },
      success_url: back + '?paid=1#upload',
      cancel_url: back + '#upload',
    });
    return json({ url: session.url });
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not open the payment page.' }, 500);
  }
});
