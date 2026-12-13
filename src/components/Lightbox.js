"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useLenis, useScrollTo } from "./SmoothScroll";

/** Expanded artwork view: a single manga spread with the piece and its story notes. */
export default function Lightbox({ items, index, onClose, onStep }) {
  const lenis = useLenis();
  const scrollTo = useScrollTo();
  const closeBtn = useRef(null);
  const returnFocus = useRef(null);
  const open = index !== null && index !== undefined;
  const item = open ? items[index] : null;

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
      if (e.key === "Tab") {
        // keep focus inside the dialog
        const f = [...document.querySelectorAll("#lightbox button, #lightbox a")];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => closeBtn.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      document.documentElement.style.overflow = "";
      returnFocus.current?.focus?.();
    };
  }, [open, lenis, onClose, onStep]);

  return (
    <AnimatePresence>
      {open && item && (
        <motion.div
          id="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${item.title}, ${item.style}`}
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-zoom-out bg-ink/92" />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-blood"
            initial={{ clipPath: "circle(0% at 50% 50%)", opacity: 1 }}
            animate={{ clipPath: "circle(80% at 50% 50%)", opacity: 0 }}
            transition={{ clipPath: { duration: 0.55, ease: [0.77, 0, 0.175, 1] }, opacity: { duration: 0.4, delay: 0.35 } }}
          />
          <motion.div
            key={item.id}
            className="relative grid max-h-full w-full max-w-6xl grid-rows-[1fr_auto] overflow-hidden bg-paper text-ink panel-border md:grid-cols-[1.25fr_1fr] md:grid-rows-1"
            initial={{ clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)", rotate: -1 }}
            animate={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", rotate: 0 }}
            exit={{ clipPath: "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)" }}
            transition={{ duration: 0.6, ease: [0.77, 0, 0.175, 1] }}
          >
            <div className="relative min-h-[45svh] overflow-hidden bg-bone md:min-h-[78svh]">
              <motion.div className="absolute inset-0" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
              <Image
                src={item.img.src}
                alt={`${item.title}: ${item.style} tattoo, ${item.placement.toLowerCase()}`}
                fill
                sizes="(max-width: 768px) 100vw, 60vw"
                className={item.img.fit === "cover" ? "object-cover" : "object-contain p-4"}
              />
              </motion.div>
              <span className="absolute left-3 top-3 bg-ink px-2 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-bone">
                {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
              </span>
            </div>
            <div className="relative flex flex-col overflow-y-auto p-5 sm:p-8">
              <div aria-hidden="true" className="halftone halftone-fade-b pointer-events-none absolute right-0 top-0 h-40 w-40 text-ink/15" />
              <p className="font-jp text-6xl font-black leading-none text-blood sm:text-8xl">{item.jp}</p>
              <h3 className="mt-4 font-display text-4xl uppercase leading-none sm:text-5xl">{item.title}</h3>
              <dl className="mt-6 grid grid-cols-3 gap-3 border-y-2 border-ink py-4 font-mono text-[11px] uppercase tracking-[0.15em]">
                <div>
                  <dt className="text-ink/55">Style</dt>
                  <dd className="mt-1 font-bold">{item.style}</dd>
                </div>
                <div>
                  <dt className="text-ink/55">Placement</dt>
                  <dd className="mt-1 font-bold">{item.placement}</dd>
                </div>
                <div>
                  <dt className="text-ink/55">Time</dt>
                  <dd className="mt-1 font-bold">{item.sessions}</dd>
                </div>
              </dl>
              <p className="mt-5 text-sm leading-relaxed text-ink/80">
                Drawn by Sameer for one person and one body. Custom pieces are never repeated, but a new story in the same spirit is always on the table.
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
                <a
                  href="#book"
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    setTimeout(() => scrollTo("#enquiry"), 80);
                  }}
                  className="inline-flex min-h-11 items-center bg-blood px-5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-bone hover:bg-blood-deep"
                >
                  Book this style
                </a>
                <div className="ml-auto flex gap-2">
                  <button type="button" onClick={() => onStep(-1)} className="grid h-11 w-11 place-items-center border-2 border-ink hover:bg-ink hover:text-paper" aria-label="Previous piece">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
                  </button>
                  <button type="button" onClick={() => onStep(1)} className="grid h-11 w-11 place-items-center border-2 border-ink hover:bg-ink hover:text-paper" aria-label="Next piece">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
                  </button>
                </div>
              </div>
            </div>
            <button
              ref={closeBtn}
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center bg-ink text-bone hover:bg-blood"
            >
              <span className="sr-only">Close artwork</span>
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.2" /></svg>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
