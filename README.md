# Kaagaz — handwritten assignment & project report studio

A production-style order site for a small handwriting studio in Hyderabad.
Next.js 16 App Router, Tailwind, a Supabase-backed store with a local JSON
fallback, a 50-slot writing queue, customer accounts, a staff desk and offline
payment at collection.

## Run locally

```powershell
cd "C:\Users\Srihitha bandari\Documents\Default Project\kaagaz"
npm install
npm run dev
```

Open <http://localhost:3000>.

No environment variables are required for the local flow. Orders are stored in
`data/orders.json` and customer accounts in `data/users.json`; both are created
on first use and ignored by git.

To store customers and orders in Supabase instead, fill in `.env.local` (see
[Supabase](#supabase) below) and run `supabase/schema.sql` once in the Supabase
SQL editor. When the Supabase variables are blank the site falls back to the
JSON files automatically, so development and offline use keep working.

## Admin desk

- URL: <http://localhost:3000/admin>
- Staff email: `kaagaz008@gmail.com` (`ADMIN_EMAIL`)
- Password: set by `ADMIN_PASSWORD` in `.env.local`. Never deploy with the old
  `123456` password.
- Only that email and password can open the desk. Production refuses to start
  unless the password is 10+ characters and `ADMIN_SECRET` is 32+ random
  characters:

```powershell
Copy-Item .env.example .env.local
# set ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_SECRET
```

The desk shows the full queue, customer contact details, collection point,
receipt and status actions. A deadline reminder banner lists confirmed or
in-progress orders due within the next 24 hours (and anything overdue).

## What works

- **50 active orders.** `lib/store.ts` serialises every read/write and counts
  orders in `pending_payment`, `confirmed` and `writing`. The 51st order is
  rejected with a 409 and the next expected slot date.
- **Automatic replenishment.** A slot is released when the desk marks an order
  `ready`, `collected` or `cancelled`.
- **Pricing.** Shared server/client quote in `lib/catalog.ts`; the server
  recomputes every amount and never trusts the client. Three services:
  - **Assignment papers** on Kaagaz paper: ₹15 per sheet, written front and back,
    so `ceil(pages / 2) × 15`. Turnaround is about one working day per 20 pages.
  - **Assignment booklets** in a customer-supplied booklet: ₹80 (3 days), ₹120
    (2 days) or ₹150 (1 day) per booklet.
  - **Project reports**: ₹399 with thermal binding, ₹349 with spiral binding or
    ₹299 print-only, for the whole document including the report text and
    formatting, with a five-working-day turnaround.
- **Order form.** Customer details, brief, collection details and payment. The
  project report mode hides assignment-only fields (pages, language, style,
  speed, booklet/paper) and adds thermal, spiral or print-only binding. The
  summary updates live.
- **Accounts.** `/signup` and `/login` create a customer session (name, mobile,
  email, password). Saved details prefill the order form. Sessions are signed
  HTTP-only cookies; passwords are stored as scrypt hashes.
- **Payments.** Offline only. Orders are confirmed immediately and the amount is
  paid at collection. No Razorpay or online checkout is exposed.
- **Tracking.** `/orders` looks up every order for a mobile number or an order
  number (`KZ-…`) and shows the live status, ready date, amount, pickup point and
  a link to the full receipt. Customers can still call +91 95155 93460 for
  pickup timings or help.
- **Reviews.** Once an order is marked `collected`, its receipt shows a star
  rating and message form. The last 4 digits of the order mobile confirm it is
  the customer; one review is allowed per order. Posted reviews appear on the
  homepage with the customer's first name and surname initial. Reviews are
  stored inside the order record, so no extra Supabase table is needed.
- **WhatsApp.** A floating chat button opens WhatsApp with the order number
  prefilled on receipt pages. When Cloud API credentials are configured, the
  studio gets a new-order alert and customers get status updates on WhatsApp.
- **Admin.** Password login with an HMAC session token, stats, filters, order
  detail, status workflow, mark-paid, cancellation, slot meter and 24-hour
  deadline reminders.

## Environment

Copy `.env.example` to `.env.local` and fill in the values you need.

| Variable | Purpose |
|---|---|
| `ADMIN_EMAIL` | Staff email allowed to open the desk. |
| `ADMIN_PASSWORD` | Staff desk password. Change this. |
| `ADMIN_SECRET` | HMAC secret for admin sessions. Use a long random string. |
| `AUTH_SECRET` | HMAC secret for customer sessions. Use a long random string. |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL, e.g. `https://xxxx.supabase.co`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional public key; the app uses the service role key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used to read and write customer data. Never expose it to the browser. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | WhatsApp number in international digits, e.g. `919515593460`. |
| `WHATSAPP_STUDIO_NUMBER` | Where new-order alerts are sent. Defaults to the chat number. |
| `WHATSAPP_PHONE_NUMBER_ID` | Cloud API phone number ID from Meta. |
| `WHATSAPP_ACCESS_TOKEN` | Cloud API access token. Server-only. |
| `WHATSAPP_NOTIFICATIONS` | Set to `false` to keep the chat button but stop automatic messages. |
| `WHATSAPP_ORDER_TEMPLATE` | Optional approved template for studio order alerts. |
| `WHATSAPP_STATUS_TEMPLATE` | Optional approved template for customer status updates. |

## Supabase

1. Create a project at <https://supabase.com>.
2. Open **SQL Editor** and run `supabase/schema.sql`. It creates
   `kaagaz_orders` and `kaagaz_users`, indexes them and enables row level
   security. The app uses the service role key, which bypasses RLS; the tables
   stay closed to public API keys.
3. In **Project Settings → API**, copy the project URL, anon key and service role
   key into `.env.local`.
4. Restart `npm run dev`.

Customer signups are mirrored into Supabase Auth, so their emails appear under
**Authentication → Users**. The site still uses its signed HttpOnly cookie for
the actual login session; Supabase Auth is kept as the visible, manageable
identity list. Customer passwords are synced to Supabase on signup. Existing
accounts can be backfilled once with:

```powershell
npm run sync-auth
```

That creates an Auth account for every existing `kaagaz_users` row. Backfilled
accounts get a temporary password that is replaced with the customer's real
password the next time they sign in.

## WhatsApp

The site has three WhatsApp touchpoints:

1. **Chat button** — a floating green button on every page (except `/admin`).
   It opens `wa.me` with a prefilled message. On an order receipt it includes
   the order number. This works immediately from `NEXT_PUBLIC_WHATSAPP_NUMBER`
   and needs no API key.
2. **New-order alerts** — after an order is placed, the studio WhatsApp receives
   the order number, customer, service, amount, ready date and pickup point.
3. **Customer status updates** — when the desk marks an order writing, ready,
   collected or cancelled, the customer gets a WhatsApp message if they ticked
   “Send pickup updates on WhatsApp”.

To enable automatic messages:

1. Create a Meta app at <https://developers.facebook.com> and add the
   **WhatsApp** product.
2. Copy the **Phone number ID** and a permanent access token into
   `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN`.
3. Set `WHATSAPP_STUDIO_NUMBER` to the studio's WhatsApp number in international
   digits.
4. Restart `npm run dev`.

Automatic messages use plain text by default. Meta only allows free-form text
within 24 hours of the customer's last message, so for reliable business-initiated
alerts create approved **utility templates** and set `WHATSAPP_ORDER_TEMPLATE`
and/or `WHATSAPP_STATUS_TEMPLATE`.

- Order template body parameters: `{{1}}` order id, `{{2}}` service,
  `{{3}}` customer name, `{{4}}` customer phone, `{{5}}` amount,
  `{{6}}` ready date, `{{7}}` pickup point.
- Status template body parameters: `{{1}}` first name, `{{2}}` order id,
  `{{3}}` status, `{{4}}` pickup point.

Failures are logged in the server console and never block an order or an admin
status change. Set `WHATSAPP_NOTIFICATIONS=false` to disable sending while
keeping the chat button.

Order rows keep the full order JSON in `data` plus searchable columns
(`customer_name`, `customer_phone`, `service_id`, `status`). Customer rows keep
the account JSON in `data` plus `name`, `email` and `phone`. You can browse both
tables in the Supabase Table Editor, and the admin desk at `/admin` keeps
working against the same data. If Supabase is unreachable the local JSON store
is still updated, so an order is never lost while the studio is offline.

## Deploying

1. Use Node.js 20.9 or newer.
2. Copy `.env.example` to `.env.local` and set:
   - `ADMIN_PASSWORD` (10+ characters) and `ADMIN_SECRET` (32+ random characters)
   - `AUTH_SECRET` (32+ random characters)
   - `NEXT_PUBLIC_SITE_URL` — the real `https://` domain, not `localhost`
   - the Supabase URL and service role key
3. Run `npm run build`, then `npm start` (or deploy the repository to
   Vercel/Render with the same environment variables).
4. Serve the site over HTTPS only. The session cookie is `Secure` in production,
   and HSTS is sent by `next.config.js`.

With Supabase configured, orders and accounts persist across serverless
instances. Without it, the JSON files suit a single-instance server; on a
read-only serverless filesystem they fall back to in-memory data and orders are
lost on restart.

## Security

Implemented in the codebase:

- **Passwords** are hashed with `scrypt` and a per-user salt. Customer passwords
  must be at least 8 characters; production refuses to start with a short admin
  password or missing/short secrets.
- **Sessions** are signed `HttpOnly`, `SameSite=Lax` cookies, `Secure` in
  production, valid for 30 days.
- **Admin desk** uses a separate HMAC token (12-hour expiry) and every admin API
  route rejects requests without it. `/admin` is `noindex`.
- **Order privacy:** the phone lookup and order API mask the customer's name,
  phone, email and address unless the signed-in customer owns the order. The
  public availability endpoint no longer lists order IDs.
- **Rate limits** apply to login, signup, admin login, order creation/lookup and
  review submission, with oversized JSON bodies rejected.
- **Headers** include a Content Security Policy, HSTS, `nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and
  `Cross-Origin-Opener-Policy`.
- **No user-generated HTML** is rendered with `dangerouslySetInnerHTML`; the only
  such use is a static JSON-LD block.
- **Dependencies** currently report zero known vulnerabilities from
  `npm audit`. Run it before every deploy.

Residual risks to keep in mind:

- The rate limiter is in-memory, so it protects a single Node process. If you
  run several instances, move the counters to a shared store (e.g. Upstash
  Redis).
- The admin bearer token is kept in `sessionStorage`, which is readable by any
  script that ever manages to run on the page. The CSP reduces that risk but
  does allow inline scripts because Next.js needs them.
- Reviews are public and confirmed only by the last four digits of the order's
  mobile number. A determined person who knows those digits could post a fake
  review. Review new entries in the admin desk; add a moderation flag if review
  spam becomes a problem.
- There is no CAPTCHA. Rate limits slow automated spam, but a botnet could still
  fill the 50 writing slots. Add a CAPTCHA or require a verified mobile number
  before accepting orders if that becomes a problem.
- A file upload is not accepted anywhere on the site, so there is no malware
  upload path. Keep the host, Node.js and dependencies patched, and never run
  the site as an administrator account.
- Back up Supabase (Database → Backups) and keep `.env.local` out of version
  control. The repository currently has no commits, so initialise git and push
  to a private remote before launch.

## Image credits

Photographs are from Unsplash and stored locally in `public/images/`. Replace
them with your own studio photography before launch.
