// Stripe calls this after a payment, a renewal, a failed card or a cancel. It records the plan in subs/<student id>.
// Deploy it with JWT verification turned off (Stripe signs its calls instead; the signature is checked below).
// Paste this whole file into a new Supabase Edge Function named "stripe-webhook".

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


const crypto = Stripe.createSubtleCryptoProvider();

async function record(s: Stripe.Subscription) {
  const uid = s.metadata?.uid;
  if (!uid) return;
  const old = await getDoc('subs/' + uid);
  if (old?.status === 'comp') return; // free access given by the admin wins
  // Newer Stripe API versions keep the period end on each item; older ones on the subscription.
  const end = (s.items?.data?.[0] as any)?.current_period_end ?? (s as any).current_period_end;
  await setSub(uid, {
    status: s.status,              // active, trialing, past_due, canceled, unpaid...
    until: end ? end * 1000 : null,
    cancel: !!s.cancel_at_period_end || !!s.cancel_at,
    customer: typeof s.customer === 'string' ? s.customer : s.customer?.id,
    sub: s.id,
    up: Date.now(),
  });
}

Deno.serve(async (req) => {
  const sig = req.headers.get('Stripe-Signature');
  const body = await req.text();
  let ev: Stripe.Event;
  try {
    ev = await stripe.webhooks.constructEventAsync(body, sig!, Deno.env.get('STRIPE_WEBHOOK_SECRET')!, undefined, crypto);
  } catch (e) {
    return new Response('Bad signature', { status: 400 });
  }
  try {
    if (ev.type === 'checkout.session.completed') {
      const cs = ev.data.object as Stripe.Checkout.Session;
      if (cs.subscription) await record(await stripe.subscriptions.retrieve(String(cs.subscription)));
    } else if (ev.type.startsWith('customer.subscription.')) {
      await record(ev.data.object as Stripe.Subscription);
    }
  } catch (e) {
    console.error(e);
    return new Response('Error', { status: 500 }); // Stripe tries again later
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
});
