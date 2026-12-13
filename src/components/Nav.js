"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useScrollTo } from "./SmoothScroll";

// what colour sits behind the chrome in each part of the book
const tones = { reveal: "dark", art: "dark", artist: "light", style: "dark", book: "red", footer: "dark" };
const toneText = { dark: "text-paper", light: "text-ink", red: "text-ink" };

export const chapters = [
  { id: "reveal", n: "00", jp: "序", label: "The Reveal" },
  { id: "art", n: "01", jp: "壱", label: "The Art" },
  { id: "artist", n: "02", jp: "弐", label: "The Artist" },
  { id: "style", n: "03", jp: "参", label: "The Style" },
  { id: "book", n: "終", jp: "終", label: "Make It Permanent" },
];

export default function Nav() {
  const [active, setActive] = useState(0);
  const [navTone, setNavTone] = useState("dark");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef(null);
  const scrollTo = useScrollTo();
  const menuBtn = useRef(null);

  useGSAP(() => {
    const triggers = chapters.map((c, i) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: "top 55%",
        end: "bottom 55%",
        refreshPriority: -1,
        onToggle: (self) => self.isActive && setActive(i),
      })
    );
    // tone under the top bar: switch when a section's edge passes the bar
    Object.keys(tones).forEach((id) => {
      const el = id === "footer" ? document.querySelector("footer") : document.getElementById(id);
      if (!el) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top 40px",
          end: "bottom 40px",
          refreshPriority: -1,
          onToggle: (self) => self.isActive && setNavTone(tones[id]),
        })
      );
    });
    triggers.push(ScrollTrigger.create({ start: () => window.innerHeight * 0.8, end: "max", onToggle: (self) => setScrolled(self.isActive) }));
    gsap.to(bar.current, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
    });
    return () => triggers.forEach((t) => t.kill());
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const sideTone = tones[chapters[active].id];
  const navText = toneText[navTone];
  const sideText = toneText[sideTone];
  const sideBar = sideTone === "dark" ? "bg-paper" : "bg-ink";

  const go = (id) => (e) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(`#${id}`);
  };

  return (
    <>
      {/* reading progress, like the edge of a page being turned */}
      <div className="fixed inset-x-0 top-0 z-[80] h-[3px] bg-transparent" aria-hidden="true">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-blood" />
      </div>

      <nav
        aria-label="Primary"
        className={`fixed inset-x-0 top-0 z-[70] flex items-center justify-between px-5 py-3 transition-[background-color,backdrop-filter] duration-300 sm:px-8 sm:py-4 ${
          scrolled ? `backdrop-blur-sm ${navTone === "light" ? "bg-paper/90" : navTone === "red" ? "bg-blood/90" : "bg-ink/85"}` : ""
        }`}
      >
        <a href="#reveal" onClick={go("reveal")} className={`group flex items-center gap-3 transition-colors duration-300 ${navText}`} data-cursor="TOP">
          <span className="font-display text-xl uppercase tracking-wide sm:text-2xl">
            Scar <span className={navTone === "red" ? "text-bone" : "text-blood"}>&</span> Stories
          </span>
          <span className="hidden font-jp text-sm opacity-70 md:inline">傷と物語</span>
        </a>

        <div className="flex items-center gap-2 sm:gap-4">
          <ul className={`hidden items-center gap-6 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 lg:flex ${navText}`}>
            {chapters.slice(1, 4).map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`} onClick={go(c.id)} className="py-3 opacity-80 transition-opacity hover:opacity-100">
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="#book"
            onClick={go("book")}
            data-cursor="BOOK"
            className={`inline-flex min-h-11 items-center px-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-bone transition-colors sm:px-5 ${navTone === "red" ? "bg-ink hover:bg-charcoal" : "bg-blood hover:bg-blood-deep"}`}
          >
            Book a session
          </a>
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="menu-panel"
            className={`grid h-11 w-11 place-items-center transition-colors duration-300 lg:hidden ${navText}`}
          >
            <span className="sr-only">Open menu</span>
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
              <path d="M3 7h18M3 12h14M3 17h18" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
            </svg>
          </button>
        </div>
      </nav>

      {/* chapter indicator, the spine of the artbook */}
      <aside aria-label="Chapter progress" className="pointer-events-none fixed left-5 top-1/2 z-[60] hidden -translate-y-1/2 xl:block">
        <ol className="space-y-3">
          {chapters.map((c, i) => (
            <li key={c.id} className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors duration-500 ${sideText}`}>
              <span className={`block h-px transition-all duration-500 ${sideBar} ${i === active ? "w-10" : "w-4 opacity-40"}`} />
              <span className={`font-jp transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-40"}`}>{c.jp}</span>
              <span className={`whitespace-nowrap transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
                {c.n === "終" ? "END" : c.n}
              </span>
              <span className="sr-only">
                Chapter {c.n}, {c.label}
                {i === active ? " (current)" : ""}
              </span>
            </li>
          ))}
        </ol>
      </aside>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-[100] flex flex-col bg-ink text-paper"
            initial={{ clipPath: "polygon(0 0, 100% 0, 100% 0, 0 0)" }}
            animate={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}
            exit={{ clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)" }}
            transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}
            onAnimationComplete={(def) => def && document.getElementById("menu-close")?.focus()}
          >
            <div className="flex items-center justify-between px-5 py-4">
              <span className="font-display text-xl uppercase">
                Scar <span className="text-blood">&</span> Stories
              </span>
              <button
                id="menu-close"
                type="button"
                onClick={() => {
                  setOpen(false);
                  menuBtn.current?.focus();
                }}
                className="grid h-11 w-11 place-items-center"
              >
                <span className="sr-only">Close menu</span>
                <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                  <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </div>
            <ol className="flex flex-1 flex-col justify-center gap-2 px-5">
              {chapters.map((c, i) => (
                <motion.li
                  key={c.id}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.5 }}
                  className="border-b border-paper/15"
                >
                  <a href={`#${c.id}`} onClick={go(c.id)} className="flex items-baseline gap-4 py-3">
                    <span className="font-jp text-lg text-blood">{c.jp}</span>
                    <span className="font-display text-5xl uppercase leading-none">{c.label}</span>
                  </a>
                </motion.li>
              ))}
            </ol>
            <p className="px-5 pb-8 font-mono text-xs uppercase tracking-[0.2em] text-ash">Shoreditch, London · By appointment</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
