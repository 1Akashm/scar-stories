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
consultation day + time, tattoo idea, optional reference image and 18+ consent. Booking rules (timezone,
opening hours, consult length, lead time, booking window) live in `src/lib/booking.js`.

The browser only talks to two Next.js route handlers, which validate again server-side, rate-limit, reject
cross-site posts, drop honeypot spam and proxy to n8n so its URLs never reach the client:

| Route | Calls | Returns |
|-------|-------|---------|
| `GET /api/availability?date=YYYY-MM-DD` | `N8N_AVAILABILITY_URL?date=…` | `{ date, availableSlots: ["12:00", …] }` |
| `POST /api/enquiry` (multipart) | `N8N_ENQUIRY_URL` with `name, email, phone, style, placement, date, time, tattoo_idea, starts_at, ends_at` (UTC ISO), `timezone, request_id` (idempotency key) and optional `reference` file | n8n should answer 2xx `{ reference }`, 409 if the slot is taken, 400 `{ errors }` |

Set these in `.env.local` (not committed):

```
N8N_AVAILABILITY_URL=https://your-n8n/webhook/availability
N8N_ENQUIRY_URL=https://your-n8n/webhook/book
N8N_WEBHOOK_SECRET=long-random-string   # sent as the x-webhook-secret header; check it in n8n
```

Without them, `npm run dev` runs in demo mode (slots from studio hours only, nothing sent, clearly
labelled in the form). A production build without them returns 503 and asks visitors to call or email.
The rate limiter is in-memory: fine for one server, use a shared limiter on serverless.

## Accessibility & performance
- `prefers-reduced-motion`: no Lenis, no pinning, no reveal animations, a 2D swipe gallery instead of WebGL.
- Phones and tablets under 768px get the swipe gallery; the WebGL canvas only renders while on screen.
- Keyboard: the hero slider supports arrow keys and Home/End; the lightbox traps focus and closes on Esc.
