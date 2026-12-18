# Turn on student accounts with Supabase

This gives the GitHub (or your own domain) copy of Claim to Pass:

- **Student sign-in:** each student signs in with an email and password and gets their own private progress, notes and scores on every device.
- **Admin statistics:** how many people use the site and how they do.
- **Admin question editing:** your edits and new questions show up for every student.
- **Admin inbox:** replies to the questions students send you.
- **Paid saved projects:** students pay a monthly fee (you set it) to save their Other exams projects. Set this up in step 6.

It takes about 10 minutes. The Supabase free plan is enough.

## 1. Create the project

1. Go to supabase.com and sign up. Signing in with GitHub is easiest.
2. Press **New project**. Give it a name such as `claim-to-pass`, set a database password (keep it somewhere safe), pick the region nearest your students, and press **Create**.
3. Wait a minute or two while it starts.

## 2. Create the tables and the security rules

1. In the left menu, open **SQL Editor**, then press **New query**.
2. Open `supabase-setup.sql` from the site folder, copy all of it, paste it in, and press **Run**. It should say "Success".
3. The admin email in that file is `jsurvey758@gmail.com`. To add another admin later, run this in a new query:
   `insert into public.admins (email) values ('someone@example.com');`

## 3. Set the sign-in options

1. Open **Authentication**, then **Sign In / Providers**, and make sure **Email** is turned on. Leave **Confirm email** on, so students must confirm their address.
2. Open **Authentication**, then **URL Configuration**:
   - **Site URL:** your site's address, for example `https://denvergithub1.github.io/Patent_Bar_Study_Site/`. Use your domain once you have one.
   - **Redirect URLs:** add the same address. Add your domain too once you have it.

   This is where the "confirm your email" and "reset your password" links send students.

## 4. Connect the site

1. Open **Project Settings**, then **API** (or **Data API**). Copy the **Project URL** and the **anon public** key.
2. Open `config.js` in the site folder and paste them:

   ```js
   supabaseUrl:'https://abcdefgh.supabase.co',
   supabaseAnonKey:'eyJhbGciOi...',
   ```

   The anon key is meant to be public. Your data is protected by the rules from step 2. Never paste the `service_role` key into the site.
3. Optional: set `requireSignIn:true` if students must sign in before using the site.
4. Upload `config.js`, `backend.js`, `app.js`, `index.html` and the `vendor` folder to GitHub.

## 5. Become the admin

1. Open the site, press **Sign in or create account** at the left, and create an account with `jsurvey758@gmail.com`.
2. Confirm your email, then sign in.
3. **Admin inbox**, **Admin statistics** and **Edit questions** now appear in the left menu.

## 6. Take payments for saved projects (Stripe)

Students who want to save their Other exams projects pay a monthly fee through Stripe. You set the price and the number of projects in **Admin statistics**, under **Saved projects plan**. Stripe charges about 2.9% plus 30 cents for each payment in the US; there is no monthly fee.

**A. Create your Stripe account**

1. Sign up at stripe.com and finish the account details (business name, bank account for payouts).
2. Leave **Test mode** on while you try it. Test card: `4242 4242 4242 4242`, any future date, any CVC.
3. Open **Developers**, then **API keys**, and copy the **Secret key** (starts with `sk_test_`, or `sk_live_` when you go live). Keep it private: it goes only into Supabase, never into the site files.
4. Open **Settings**, then **Billing**, then **Customer portal**, and press **Activate**. This is the page where students update their card or cancel.

**B. Add the three payment functions to Supabase**

The code is in the site folder under `supabase/functions`. For each of `create-checkout`, `billing-portal` and `stripe-webhook`:

1. In Supabase, open **Edge Functions**, press **Deploy a new function**, then **Via Editor**.
2. Name it exactly as the folder (for example `create-checkout`), delete the sample code, paste the whole `index.ts` from that folder, and press **Deploy**.
3. For `stripe-webhook` only: open its **Details** and turn **off** "Enforce JWT verification" (Stripe signs its own calls; the function checks the signature).

If you use the Supabase command line instead: `supabase functions deploy create-checkout`, `supabase functions deploy billing-portal` and `supabase functions deploy stripe-webhook --no-verify-jwt`.

**C. Tell Stripe where to send payment news**

1. In Stripe, open **Developers**, then **Webhooks**, and press **Add endpoint**.
2. Endpoint URL: `https://<your project>.supabase.co/functions/v1/stripe-webhook` (your Project URL from step 4, plus `/functions/v1/stripe-webhook`).
3. Choose these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Press **Add endpoint**.
4. Open the new endpoint and copy its **Signing secret** (starts with `whsec_`).

**D. Give the functions their secrets**

In Supabase, open **Edge Functions**, then **Secrets**, and add:

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | the secret key from A3 |
| `STRIPE_WEBHOOK_SECRET` | the signing secret from C4 |
| `SITE_URL` | your site's address, for example `https://claimtopass.com` (students are sent back here after paying) |

**E. Run the database file again**

Run `supabase-setup.sql` again (SQL Editor, New query, paste, Run). The new version stops students from changing their own plan record. It is safe to run again.

**F. Try it**

Switch the site to **Other exams**, open **Upload an exam**, and press **Subscribe** under My projects. Pay with the test card. You come back to the site and, within a few seconds, "Saving plan active" shows. Under **Admin statistics**, the student shows as Paying.

When it works, switch Stripe to live mode, replace `STRIPE_SECRET_KEY` with the live key, and add the webhook again in live mode with its own signing secret.

**Changing the price:** set it under Admin statistics. New subscribers pay the new price. People who already pay keep their old price; to move them, they cancel and subscribe again.

**Free access:** in Admin statistics, press **Give free access** next to a student. No payment is needed for them.

## Good to know

- **Inactive projects pause:** Supabase pauses free projects after about a week with no visitors. If that happens, open the Supabase dashboard and press **Restore**. Once students use the site every few days, it stays awake. To avoid pauses, upgrade to the Pro plan.
- **Without config.js filled in,** the site still works. Progress is then saved in each student's browser only.
- **Inside Claude,** the copy of the site keeps using Claude's sign-in and ignores these settings.
