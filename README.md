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
| 終 | Make It Permanent: validated enquiry form with reference preview (demo submit) | `Booking.js` |

Content (business details, gallery, styles) lives in `src/data/content.js`.

## Images
- `npm run prepare-art` re-creates `public/art/*.webp` (and the hero's pencil-sketch twin) from the
  original `tattoo/` folder, which is never modified. `17.png` (watermarked) and the `.avif` files are not used.
- Other photography is loaded from Unsplash via `src/lib/image-loader.js`.
- Several flash designs carry third-party watermarks; confirm rights before using them on a live site.

## Going live
The form currently simulates sending. Replace the marked block in `Booking.js` `submit()` with a POST to
your form service or an API route.

## Accessibility & performance
- `prefers-reduced-motion`: no Lenis, no pinning, no reveal animations, a 2D swipe gallery instead of WebGL.
- Phones and tablets under 768px get the swipe gallery; the WebGL canvas only renders while on screen.
- Keyboard: the hero slider supports arrow keys and Home/End; the lightbox traps focus and closes on Esc.
