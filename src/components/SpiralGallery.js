"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { gallery } from "@/data/content";
import { useCanRun3D, useMediaQuery } from "@/lib/hooks";
import ChapterTitle from "./ChapterTitle";
import Lightbox from "./Lightbox";

const SpiralScene = dynamic(() => import("./SpiralScene"), { ssr: false });

const textureUrl = (img) => (img.src.startsWith("http") ? `${img.src}&w=720&q=72&fm=jpg` : img.src);

/**
 * CHAPTER 01 — THE ART
 * The portfolio wound around a helix. Scrolling flies the camera down the spiral: each
 * piece swings in to be read, then peels away past the lens. The pointer steers the camera.
 */
export default function SpiralGallery() {
  const root = useRef(null);
  const stage = useRef(null);
  const progress = useRef(0);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [inView, setInView] = useState(false);
  const can3D = useCanRun3D();
  const touch = useMediaQuery("(hover: none)");
  const items = useMemo(() => gallery.map((g) => ({ ...g, texture: textureUrl(g.img) })), []);
  const n = items.length;

  useGSAP(
    () => {
      if (!can3D) return;
      const st = ScrollTrigger.create({
        trigger: stage.current,
        start: "top top",
        end: () => `+=${window.innerHeight * n * 0.5}`,
        pin: true,
        scrub: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          progress.current = self.progress;
          const idx = Math.min(n - 1, Math.floor(self.progress * (n - 1) + 0.5));
          setActive((prev) => (prev === idx ? prev : idx));
        },
      });
      gsap.from(stage.current.querySelector("[data-canvas]"), {
        scale: 1.35,
        autoAlpha: 0,
        ease: "power2.out",
        scrollTrigger: { trigger: stage.current, start: "top 90%", end: "top top", scrub: true },
      });
      return () => st.kill();
    },
    { scope: root, dependencies: [can3D], revertOnUpdate: true }
  );

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "200px" });
    if (stage.current) io.observe(stage.current);
    return () => io.disconnect();
  }, [can3D]);

  const step = useCallback((d) => setSelected((s) => (s === null ? s : (s + d + n) % n)), [n]);
  const close = useCallback(() => setSelected(null), []);
  const shown = items[hovered ?? active];

  return (
    <section id="art" ref={root} aria-label="Chapter 01, The Art" className="relative bg-ink text-paper">
      <div className="relative mx-auto max-w-[1600px] px-5 pb-10 pt-28 sm:px-10 sm:pt-36 xl:pl-40">
        <ChapterTitle number="01" kanji="第一章" title="The Art" kicker="Sameer's portfolio, wound in a spiral" />
        <p className="mt-6 max-w-xl text-base leading-relaxed text-paper/75 sm:text-lg">
          {n} stories from the chair. {!can3D
            ? "Swipe through the pages and tap one to open it."
            : touch
              ? "Scroll to fly down the spiral, drag to steer, and tap a page to step inside it."
              : "Scroll to fly down the spiral, move the mouse to steer, hover a page to bring its colour back, click to step inside it."}
        </p>
      </div>

      {can3D ? (
        // Stable wrapper: GSAP's pin moves the stage into a .pin-spacer, so React must never
        // remove the stage itself. When the layout swaps to the strip, React removes this
        // wrapper (still a direct child of the section) and the pinned stage goes with it.
        <div>
        <div ref={stage} className="relative h-[100svh] overflow-hidden">
          <div aria-hidden="true" className="speedlines absolute inset-0 text-charcoal opacity-70" />
          <div
            data-canvas
            className="absolute inset-0"
            data-cursor={hovered !== null ? "OPEN" : undefined}
            style={{ cursor: hovered !== null ? "pointer" : "default" }}
          >
            <SpiralScene items={items} progress={progress} hoveredIndex={hovered ?? (touch ? active : null)} onHover={setHovered} onSelect={setSelected} active={inView && selected === null} sway={touch} />
          </div>

          {/* caption panel: a manga narration box */}
          <div className="pointer-events-none absolute bottom-6 left-5 w-[min(24rem,calc(100%-2.5rem))] sm:bottom-10 sm:left-10 xl:left-40">
            <AnimatePresence mode="wait">
              <motion.div
                key={shown.id}
                initial={{ opacity: 0, y: 14, clipPath: "inset(0 100% 0 0)" }}
                animate={{ opacity: 1, y: 0, clipPath: "inset(0 0% 0 0)" }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35, ease: [0.77, 0, 0.175, 1] }}
                className="border-2 border-paper bg-ink/85 p-4 backdrop-blur-sm"
              >
                <div className="flex items-baseline justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">
                  <span>
                    {String(items.indexOf(shown) + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                  </span>
                  <span className="text-blood">{shown.style}</span>
                </div>
                <div className="mt-2 flex items-end gap-3">
                  <span className="font-jp text-4xl font-black leading-none text-paper">{shown.jp}</span>
                  <h3 className="font-display text-2xl uppercase leading-none sm:text-3xl">{shown.title}</h3>
                </div>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.15em] text-paper/60">
                  {shown.placement} · {shown.sessions}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* depth HUD */}
          <div aria-hidden="true" className="pointer-events-none absolute left-5 top-6 font-mono text-[11px] uppercase tracking-[0.2em] text-paper/70 sm:left-10 sm:top-24 xl:left-40">
            <p>
              深さ · Depth <span className="text-blood">{String((active + 1) * 42).padStart(3, "0")}m</span>
            </p>
            <p className="mt-1 font-display text-[clamp(4rem,9vw,8rem)] leading-none text-outline-paper">{String(active + 1).padStart(2, "0")}</p>
          </div>

          {/* page ticks */}
          <ol aria-hidden="true" className="absolute right-5 top-1/2 flex -translate-y-1/2 flex-col gap-2 sm:right-10">
            {items.map((it, i) => (
              <li key={it.id} className={`h-[3px] transition-all duration-300 ${i === active ? "w-8 bg-blood" : "w-3 bg-paper/30"}`} />
            ))}
          </ol>

          {/* accessible equivalent of the canvas */}
          <ul className="sr-only">
            {items.map((it, i) => (
              <li key={it.id}>
                <button type="button" onClick={() => setSelected(i)}>
                  Open {it.title}, {it.style}
                </button>
              </li>
            ))}
          </ul>
        </div>
        </div>
      ) : (
        <MobileStrip items={items} onSelect={setSelected} />
      )}

      <Lightbox items={items} index={selected} onClose={close} onStep={step} />
    </section>
  );
}

/** Lighter swipe gallery for phones and reduced motion: same pieces, same lightbox. */
function MobileStrip({ items, onSelect }) {
  return (
    <div className="pb-20">
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-5 pb-6 [scrollbar-width:none] sm:px-10" aria-label="Portfolio">
        {items.map((it, i) => (
          <li key={it.id} className="w-[72vw] max-w-[22rem] shrink-0 snap-center">
            <button type="button" onClick={() => onSelect(i)} className="group block w-full text-left" aria-label={`Open ${it.title}, ${it.style}`}>
              <div className={`relative aspect-[7/10] overflow-hidden border-2 border-paper ${i % 2 ? "rotate-1" : "-rotate-1"} bg-bone`}>
                <Image
                  src={it.img.src}
                  alt=""
                  fill
                  sizes="72vw"
                  className={`${it.img.fit === "cover" ? "object-cover" : "object-contain p-3"} grayscale transition duration-500 group-hover:grayscale-0 group-focus-visible:grayscale-0`}
                />
                <span className="absolute left-2 top-2 bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-bone">{it.style}</span>
                <span className="absolute bottom-2 right-2 font-jp text-3xl font-black text-blood drop-shadow-[2px_2px_0_#0a0a0a]">{it.jp}</span>
              </div>
              <p className="mt-3 font-display text-2xl uppercase leading-none">{it.title}</p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ash">
                {it.placement} · {it.sessions}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
