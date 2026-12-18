// Opens Stripe's own page where a student updates their card or cancels the plan.
// Paste this whole file into a new Supabase Edge Function named "billing-portal".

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
    const sub = await getDoc('subs/' + user.id);
    if (!sub?.customer) return json({ error: 'No plan to manage.' }, 404);
    const p = await stripe.billingPortal.sessions.create({ customer: sub.customer, return_url: backUrl(req, body.back) + '#upload' });
    return json({ url: p.url });
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not open the billing page.' }, 500);
  }
});
