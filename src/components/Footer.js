"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { studio } from "@/data/content";
import { Hanko } from "./Ink";
import { useScrollTo } from "./SmoothScroll";

/** The back cover: a manga page grid with the studio's details in its panels. */
export default function Footer() {
  const root = useRef(null);
  const scrollTo = useScrollTo();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from(root.current.querySelectorAll("[data-cell]"), {
          clipPath: "inset(0 100% 0 0)",
          duration: 0.9,
          stagger: 0.08,
          ease: "expo.inOut",
          scrollTrigger: { trigger: root.current, start: "top 85%", toggleActions: "play play none none" },
        });
        gsap.fromTo(root.current.querySelector("[data-giant]"), { yPercent: 40 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true } });
      });
    },
    { scope: root }
  );

  return (
    <footer ref={root} className="relative overflow-hidden bg-ink pb-8 pt-20 text-paper">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-10 xl:pl-40">
        <div className="grid gap-[3px] bg-paper p-[3px] md:grid-cols-12">
          <div data-cell className="relative bg-ink p-6 md:col-span-5 md:row-span-2 md:p-8">
            <div className="relative inline-block bg-bone px-5 py-4 text-ink">
              <p className="font-display text-3xl uppercase leading-none sm:text-4xl">See you in the chair.</p>
              <svg aria-hidden="true" viewBox="0 0 40 30" className="absolute -bottom-[26px] left-10 w-10">
                <path d="M0 0 L40 0 L8 30 Z" fill="var(--color-bone)" />
              </svg>
            </div>
            <p className="mt-12 max-w-sm text-sm leading-relaxed text-paper/70">
              {studio.name} is a private, appointment-only studio. No walk-ins, no flash days, just one story at a time.
            </p>
            <div className="mt-8 w-16">
              <Hanko />
            </div>
          </div>
          <div data-cell className="bg-ink p-6 md:col-span-4 md:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">Studio · 所在地</p>
            <address className="mt-3 not-italic leading-relaxed">
              {studio.address.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
            </address>
            <p className="mt-2 text-sm text-paper/60">5 min from Shoreditch High Street station</p>
          </div>
          <div data-cell className="bg-ink p-6 md:col-span-3 md:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">Hours · 営業</p>
            <dl className="mt-3 space-y-1 text-sm">
              {studio.hours.map(([d, h]) => (
                <div key={d} className="flex flex-wrap justify-between gap-x-3">
                  <dt>{d}</dt>
                  <dd className="text-paper/70">{h}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div data-cell className="bg-ink p-6 md:col-span-4 md:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">Contact · 連絡</p>
            <p className="mt-3">
              <a className="inline-flex min-h-11 items-center underline decoration-blood decoration-2 underline-offset-4 hover:text-blood" href={`mailto:${studio.email}`}>
                {studio.email}
              </a>
            </p>
            <p>
              <a className="inline-flex min-h-11 items-center hover:text-blood" href={`tel:${studio.phone.replace(/\s/g, "")}`}>
                {studio.phone}
              </a>
            </p>
          </div>
          <div data-cell className="bg-ink p-6 md:col-span-3 md:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">Follow · 追跡</p>
            <ul className="mt-3">
              {studio.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 hover:text-blood">
                    {s.label}
                    {s.href.startsWith("http") && <span className="sr-only">(opens in a new tab)</span>}
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
                      <path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.2" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
            <p className="font-mono text-[11px] text-paper/60">{studio.handle}</p>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="relative mt-10 select-none overflow-hidden">
        <p data-giant className="whitespace-nowrap text-center font-jp text-[26vw] font-black leading-[0.9] text-outline-paper opacity-25">
          {studio.jp}
        </p>
      </div>

      <div className="mx-auto mt-6 flex max-w-[1600px] flex-col gap-4 px-5 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/60 sm:flex-row sm:items-center sm:justify-between sm:px-10 xl:pl-40">
        <p>© 2026 {studio.name} · 完</p>
        <p className="normal-case tracking-normal">Placeholder photography from Unsplash. Flash artwork shown for demo purposes.</p>
        <button type="button" onClick={() => scrollTo("#reveal")} className="inline-flex min-h-11 items-center gap-2 self-start text-paper hover:text-blood sm:self-auto">
          Back to chapter 00
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        </button>
      </div>
    </footer>
  );
}
