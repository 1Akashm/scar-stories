# Scar & Stories (傷と物語)

A single-page, manga-inspired tattoo studio site: Next.js (App Router, JavaScript), Tailwind CSS v4,
GSAP + ScrollTrigger + SplitText, Lenis, React Three Fiber and Framer Motion.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Chapters
| # | Section | Component |
|---|---------|-----------|
| 00 | The Reveal: sketch → ink slider, 3D mouse parallax, zoom-through ink flood | `src/components/Hero.js` |
| 01 | The Art: scroll-driven 3D spiral gallery (WebGL shader: halftone → mono → colour on hover), lightbox | `SpiralGallery.js`, `SpiralScene.js`, `Lightbox.js` |
| 02 | The Artist: editorial spread, panel-cut reveals, layered parallax, ink-in quote | `Artist.js` |
| 03 | The Style: pinned horizontal manga pages (stacked on mobile) | `Styles.js` |
| 終 | Make It Permanent: enquiry form with live consult-time picker, posting to n8n via `/api` routes | `Booking.js` |

Content (business details, gallery, styles) lives in `src/data/content.js`.

## Images
- `npm run prepare-art` re-creates `public/art/*.webp` (and the hero's pencil-sketch twin) from the
  original `tattoo/` folder, which is never modified. `17.png` (watermarked) and the `.avif` files are not used.
- Other photography is loaded from Unsplash via `src/lib/image-loader.js`.
- Several flash designs carry third-party watermarks; confirm rights before using them on a live site.

## Going live
The enquiry form follows `scar-stories-n8n-appointment-guide.pdf`: name, email, phone, style, placement,
consultation day + time, tattoo idea and 18+ consent. A reference-photo upload is built but switched off
(`booking.referenceUpload` in `src/lib/booking.js`) until photo storage is set up. Booking rules (timezone,
opening hours, consult length, lead time, booking window) live in `src/lib/booking.js`. Times are Nepal
Time (`Asia/Kathmandu`, UTC+05:45), shown on a 12-hour clock (1:00 PM) and stored in the database as UTC.

The browser only talks to two Next.js route handlers, which validate again server-side, rate-limit, reject
cross-site posts, drop honeypot spam and keep every URL and key on the server:

| Route | Calls | Returns |
|-------|-------|---------|
| `GET /api/availability?date=YYYY-MM-DD` | Supabase `reserved_periods` (booked times) and, if set, `N8N_AVAILABILITY_URL?date=…` (Google Calendar) | `{ date, slots: [{ time: "13:00", available: false }, …], availableSlots: [...] }`. Booked times come back `available: false` and show greyed out, unclickable |
| `POST /api/enquiry` (multipart) | re-checks the slot in Supabase (409 if booked), then `N8N_ENQUIRY_URL` with `name, email, phone, style, placement, date, time, tattoo_idea, starts_at, ends_at` (UTC ISO), `timezone, request_id` (idempotency key) and optional `reference` file | n8n should answer 2xx `{ reference }`, 409 if the slot is taken, 400 `{ errors }` |

Set these in `.env.local` (not committed):

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=...                    # Project Settings → API: the anon / publishable key (NOT service_role)
N8N_AVAILABILITY_URL=https://your-n8n/webhook/availability
N8N_ENQUIRY_URL=https://your-n8n/webhook/book
N8N_WEBHOOK_SECRET=long-random-string   # sent as the x-webhook-secret header; check it in n8n
```

Without Supabase or n8n configured, `npm run dev` runs in demo mode (slots from studio hours only, nothing
sent, clearly labelled in the form). A production build without them returns 503 and asks visitors to call or email.
The rate limiter is in-memory: fine for one server, use a shared limiter on serverless.

### Supabase (reservations database)
n8n writes bookings with the service_role key. The website only holds the public anon key, on the server,
and can only call `reserved_periods` (start/end times, max 7-day window); it cannot read the table or book.
Migrations in `supabase/migrations/` (applied to your project): the `reservations`
table from the guide, a no-overlap exclusion constraint so two live bookings can never share a time, RLS on
with no public table access, and four functions.

1. Create a project at supabase.com (region near the studio).
2. SQL Editor → paste each migration file in order → Run. They are safe to run again.
3. Project Settings → API: copy the Project URL and the `service_role` key into an n8n credential
   (Supabase type, or a Header Auth credential with `apikey` + `Authorization: Bearer …` for HTTP Request nodes).
   Never put the service_role key in the website or in git.

| n8n workflow | Call (`POST {SUPABASE_URL}/rest/v1/rpc/<name>`) | Body | Result |
|---|---|---|---|
| 1 Availability | `reserved_periods` | `{"p_from": "...", "p_to": "..."}` | `[{starts_at, ends_at}]`, no customer data |
| 2 Submit | `reserve_slot` | `p_request_id, p_name, p_email, p_phone, p_style, p_placement, p_tattoo_idea, p_starts_at, p_ends_at` | `{"result": "created" \| "duplicate" \| "slot_taken", "reservation": {...}}` |
| 3 Approval | `set_reservation_status` | `{"p_id": "...", "p_status": "confirmed" \| "rejected" \| "cancelled"}` | updated row, or `null` if it was already handled |
| 4 Expiry (schedule) | `expire_pending_reservations` | `{}` | rows just expired, so their calendar holds can be deleted |

After `reserve_slot` creates the calendar event, store its ID with a PATCH to
`/rest/v1/reservations?id=eq.<id>` and body `{"calendar_event_id": "..."}`. If the calendar step fails, call
`set_reservation_status` with `cancelled` to release the slot. Pending holds expire after 4 days (`expires_at` default).

### n8n workflows
`n8n/2-book-appointment.json` (website → validate → Google Calendar check → insert into Supabase → emails)
and `n8n/3-admin-action.json` (approve/reject links from the artist email). Import via Workflows → Import
from file, attach credentials (Supabase, Google Calendar, Gmail, and a Header Auth credential named
`x-webhook-secret` whose value equals `N8N_WEBHOOK_SECRET`), then activate. Their rules (every day
10:00–18:00 Nepal time, 60-minute slots) must match `src/lib/booking.js`. Approve/reject links are
protected by each booking's `admin_token`, not a header, because they are opened from an email.

### Before you import the n8n workflows
Both files ship with placeholders so no personal details are in the repo. Fill these in, then save and
switch the workflows on:

- `n8n/2-book-appointment.json` → **Email Artist** → To: your admin/artist email (placeholder
  `ADMIN_EMAIL`), and the approve/reject link URL in the email body (placeholder
  `https://YOUR-ADMIN-WEBHOOK`) → your admin-action workflow's live address.
- `n8n/2-book-appointment.json` and `n8n/3-admin-action.json` → **Google Calendar** field: select the
  calendar that belongs to your admin/artist account (placeholder `ADMIN_EMAIL`).
- Credentials on the nodes: Supabase (secret key), Google Calendar, Gmail (the admin/artist account),
  and Header Auth for the booking webhook with value = `N8N_WEBHOOK_SECRET`.

## Accessibility & performance
- `prefers-reduced-motion`: no Lenis, no pinning, no reveal animations, a 2D swipe gallery instead of WebGL.
- Phones and tablets under 768px get the swipe gallery; the WebGL canvas only renders while on screen.
- Keyboard: the hero slider supports arrow keys and Home/End; the lightbox traps focus and closes on Esc.