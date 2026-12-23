"use client";
import { useRef } from "react";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";

/**
 * Manga chapter opener: a diagonal panel cut wipes in, the kanji chapter number
 * stamps down, and the title rises letter by letter as the reader arrives.
 */
export default function ChapterTitle({ number, kanji, title, kicker, tone = "dark", align = "left", className = "" }) {
  const ref = useRef(null);
  const ink = tone === "dark" ? "text-paper" : "text-ink";
  const sub = tone === "dark" ? "text-ash" : "text-ink/60";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const split = SplitText.create(ref.current.querySelector("[data-title]"), { type: "chars", mask: "chars" });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: ref.current, start: "top 82%", toggleActions: "play play none none" },
        });
        gsap.set(ref.current.querySelectorAll("[data-reveal]"), { visibility: "visible" });
        tl.fromTo(
          ref.current.querySelector("[data-cut]"),
          { clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)" },
          { clipPath: "polygon(0 0, 100% 0, 92% 100%, 0 100%)", duration: 0.9, ease: "expo.inOut" }
        )
          .from(ref.current.querySelector("[data-kanji]"), { scale: 1.8, autoAlpha: 0, rotate: -8, duration: 0.5, ease: "back.out(2)" }, "-=0.35")
          .from(split.chars, { yPercent: 110, duration: 0.8, stagger: 0.025, ease: "expo.out" }, "-=0.3")
          .from(ref.current.querySelector("[data-kicker]"), { autoAlpha: 0, x: -20, duration: 0.6 }, "-=0.6");
        return () => split.revert();
      });
    },
    { scope: ref }
  );

  return (
    <header ref={ref} className={`relative ${align === "right" ? "text-right" : ""} ${className}`}>
      <div data-reveal className={`flex items-end gap-4 sm:gap-6 ${align === "right" ? "flex-row-reverse" : ""}`}>
        <div data-cut className="relative bg-blood px-3 py-2 sm:px-4 sm:py-3">
          <span data-kanji className="block font-jp text-2xl font-black leading-none text-bone sm:text-3xl">
            {kanji}
          </span>
        </div>
        <p data-kicker className={`pb-1 font-mono text-[11px] uppercase tracking-[0.3em] sm:text-xs ${sub}`}>
          Chapter {number}
          {kicker ? <span className="hidden sm:inline"> · {kicker}</span> : null}
        </p>
      </div>
      <h2 data-title className={`mt-4 font-display text-[clamp(3.5rem,11vw,11rem)] uppercase leading-[0.85] tracking-tight ${ink}`}>
        {title}
      </h2>
    </header>
  );
}
