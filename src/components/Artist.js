"use client";
import { useRef } from "react";
import Image from "next/image";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { artist, studio } from "@/data/content";
import ChapterTitle from "./ChapterTitle";
import { Enso, Hanko, InkSplat, SfxBurst } from "./Ink";

/**
 * CHAPTER 02 — THE ARTIST: SAMEER
 * Black page turns to paper. A giant name slides behind the portrait, which opens through
 * a slit; a pencil sketch drifts over it at its own depth. Process photos overlap like a
 * collage on four parallax speeds, and the philosophy inks itself in as you read.
 * Photography is studio/process stock: captions never claim the people pictured are Sameer.
 */
export default function Artist() {
  const root = useRef(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.set(q("[data-reveal]"), { visibility: "visible" });
        const st = (trigger, extra) => ({ trigger, start: "top bottom", end: "bottom top", scrub: true, ...extra });

        // page turn: the paper slides in over the black with a slanted edge
        gsap.fromTo(
          root.current,
          { clipPath: "polygon(0 12%, 100% 0%, 100% 100%, 0 100%)" },
          { clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)", ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 15%", scrub: true } }
        );

        // the name slides across behind the portrait, two lines in opposite directions
        gsap.fromTo(q("[data-name='a']"), { xPercent: 12 }, { xPercent: -22, ease: "none", scrollTrigger: st(q("[data-intro]")[0]) });
        gsap.fromTo(q("[data-name='b']"), { xPercent: -26 }, { xPercent: 6, ease: "none", scrollTrigger: st(q("[data-intro]")[0]) });

        // portrait: slit opens vertically, then the photo settles from a zoom
        const portrait = q("[data-portrait]")[0];
        gsap
          .timeline({ scrollTrigger: { trigger: portrait, start: "top 80%", toggleActions: "play play none none" } })
          .fromTo(portrait, { clipPath: "inset(48% 0% 48% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut" })
          .from(portrait.querySelector("img"), { scale: 1.45, duration: 1.8, ease: "expo.out" }, 0.25)
          .from(q("[data-sketch]"), { autoAlpha: 0, rotate: -14, scale: 0.8, duration: 1.4, ease: "expo.out" }, 0.6);
        gsap.to(q("[data-sketch]"), { yPercent: -28, rotate: 8, ease: "none", scrollTrigger: st(portrait) });

        // collage panels: each cuts in from a different edge
        const cuts = ["polygon(0 0, 0 0, 0 100%, 0 100%)", "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)", "polygon(0 0, 100% 0, 100% 0, 0 0)", "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)"];
        q("[data-panel]").forEach((el, i) => {
          gsap
            .timeline({ scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play play none none" } })
            .fromTo(el, { clipPath: cuts[i % 4] }, { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", duration: 1.1, ease: "expo.inOut" })
            .from(el.querySelector("img"), { scale: 1.35, duration: 1.5, ease: "expo.out" }, 0.15);
        });

        // multi-layer parallax: decorative layers and photos at their own speeds
        q("[data-speed]").forEach((el) => {
          const s = parseFloat(el.dataset.speed);
          gsap.fromTo(el, { yPercent: s * 22 }, { yPercent: -s * 22, ease: "none", scrollTrigger: st(el) });
        });

        gsap.fromTo(q("[data-enso]"), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: q("[data-enso-wrap]")[0], start: "top 80%", end: "center 40%", scrub: true } });

        // bio: lines rise in from a mask
        const bio = SplitText.create(q("[data-bio-lines]"), { type: "lines", mask: "lines" });
        gsap.from(bio.lines, { yPercent: 100, stagger: 0.06, duration: 1, ease: "expo.out", scrollTrigger: { trigger: q("[data-bio]")[0], start: "top 75%", toggleActions: "play play none none" } });
        gsap.from(q("[data-fact]"), { scaleX: 0, transformOrigin: "left center", stagger: 0.12, duration: 0.9, ease: "expo.inOut", scrollTrigger: { trigger: q("[data-facts]")[0], start: "top 85%", toggleActions: "play play none none" } });

        // philosophy: words go from pencil to ink as you read
        const quote = SplitText.create(q("[data-quote]")[0], { type: "words" });
        gsap.fromTo(quote.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q("[data-quote]")[0], start: "top 80%", end: "bottom 45%", scrub: true } });

        // process: each step wipes in, its numeral stamps down
        q("[data-step]").forEach((el) => {
          gsap
            .timeline({ scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play play none none" } })
            .from(el, { clipPath: "inset(0 100% 0 0)", duration: 0.9, ease: "expo.inOut" })
            .from(el.querySelector("[data-num]"), { scale: 2.4, autoAlpha: 0, duration: 0.5, ease: "back.out(2)" }, 0.45);
        });

        return () => {
          bio.revert();
          quote.revert();
        };
      });
    },
    { scope: root }
  );

  return (
    <section id="artist" ref={root} aria-label="Chapter 02, The Artist: Sameer" className="paper-texture relative overflow-hidden text-ink">
      <div className="relative mx-auto max-w-[1600px] px-5 pb-28 pt-28 sm:px-10 sm:pt-36 xl:pl-40">
        <ChapterTitle number="02" kanji="第二章" title="The Artist" tone="light" kicker="Sameer, the hand behind the needle" />

        {/* ---- intro: giant name behind the portrait ---- */}
        <div data-intro className="relative mt-10 sm:mt-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-10%] top-[4%] z-0 select-none font-display uppercase leading-[0.78]">
            <p data-name="a" className="whitespace-nowrap text-[clamp(8rem,30vw,30rem)] text-ink">
              Sameer
            </p>
            <p data-name="b" className="whitespace-nowrap text-[clamp(8rem,30vw,30rem)] text-outline">
              サミール Sameer
            </p>
          </div>
          <div aria-hidden="true" data-speed="1.4" className="pointer-events-none absolute right-[6%] top-[38%] z-0 aspect-square w-[42vw] max-w-[560px] rounded-full bg-blood" />
          <div aria-hidden="true" data-speed="-1" className="halftone-lg halftone-radial pointer-events-none absolute left-[2%] top-[10%] z-0 h-[60%] w-[40%] text-ink/30" />

          <div className="relative z-10 grid grid-cols-12 gap-x-4 pt-[18vw] lg:gap-x-6">
            <figure className="relative col-span-12 sm:col-span-8 sm:col-start-3 lg:col-span-5 lg:col-start-4">
              <div data-portrait data-reveal className="relative aspect-[3/4] overflow-hidden bg-ink panel-border">
                <Image src={artist.portrait.src} alt={artist.portrait.alt} fill sizes="(max-width: 1024px) 70vw, 40vw" className="object-cover" />
                <div aria-hidden="true" className="halftone halftone-fade-b absolute inset-x-0 top-0 h-1/3 text-ink/40" />
              </div>
              {/* the pencil sketch, a layer above the photo */}
              <div aria-hidden="true" data-sketch className="pointer-events-none absolute -right-[22%] -top-[14%] w-[62%]">
                <Image src={artist.sketch.src} alt="" width={artist.sketch.w} height={artist.sketch.h} sizes="25vw" className="h-auto w-full rotate-6 opacity-80" />
              </div>
              <figcaption className="mt-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60">
                <span>Fig. 01 · Inside the studio</span>
                <span className="font-jp text-ink">{artist.jp}</span>
              </figcaption>
              <div className="absolute -left-4 -top-6 w-16 -rotate-6 sm:-left-8 sm:w-20">
                <Hanko />
              </div>
            </figure>
          </div>
        </div>

        {/* ---- bio + overlapping process collage ---- */}
        <div className="mt-24 grid grid-cols-12 gap-x-4 gap-y-14 lg:mt-32 lg:gap-x-6">
          <div data-bio className="relative col-span-12 lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">Resident artist · {studio.name} · since {artist.since}</p>
            <h3 className="mt-3 font-display text-[clamp(4rem,9vw,9rem)] uppercase leading-[0.82]">
              Sameer<span className="text-blood">.</span>
            </h3>
            {artist.bio.map((p, i) => (
              <p key={i} data-bio-lines className={`mt-5 max-w-lg leading-relaxed ${i ? "text-base text-ink/75" : "text-lg text-ink/85"}`}>
                {p}
              </p>
            ))}
            <ul data-facts className="mt-10 max-w-lg font-mono text-[11px] uppercase tracking-[0.14em]">
              {artist.facts.map(([k, v]) => (
                <li key={k} className="relative flex items-baseline justify-between gap-4 py-3">
                  <span data-fact aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-ink" />
                  <span>{k}</span>
                  <span className="font-display text-3xl tracking-normal">{v}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative col-span-12 min-h-[600px] sm:min-h-[780px] lg:col-span-7">
            <figure data-speed="-0.6" className="absolute left-0 top-0 w-[72%] -rotate-2">
              <div data-panel data-reveal className="relative aspect-[4/3] overflow-hidden bg-ink panel-border">
                <Image src={artist.working.src} alt={artist.working.alt} fill sizes="(max-width: 1024px) 70vw, 40vw" className="object-cover" />
              </div>
              <figcaption className="absolute -top-3 left-3 z-10 bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-paper">Fig. 02 · Linework</figcaption>
            </figure>
            <figure data-speed="0.9" className="absolute right-0 top-[24%] w-[44%] rotate-3">
              <div data-panel data-reveal className="relative aspect-[3/4] overflow-hidden bg-ink panel-border">
                <Image src={artist.lining.src} alt={artist.lining.alt} fill sizes="(max-width: 1024px) 45vw, 25vw" className="object-cover" />
              </div>
              <figcaption className="absolute -top-3 left-3 z-10 bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-paper">Fig. 03 · Over the stencil</figcaption>
            </figure>
            <figure data-speed="0.3" className="absolute bottom-0 left-[8%] w-[40%] rotate-1">
              <div data-panel data-reveal className="relative aspect-square overflow-hidden bg-ink panel-border">
                <Image src={artist.flash.src} alt={artist.flash.alt} fill sizes="(max-width: 1024px) 40vw, 22vw" className="object-cover" />
              </div>
              <figcaption className="absolute -top-3 left-3 z-10 bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-paper">Fig. 04 · Drawn by hand first</figcaption>
            </figure>
            <figure data-speed="-1.2" className="absolute bottom-[8%] right-[6%] w-[30%] -rotate-3">
              <div data-panel data-reveal className="relative aspect-[3/4] overflow-hidden bg-ink panel-border">
                <Image src={artist.machine.src} alt={artist.machine.alt} fill sizes="(max-width: 1024px) 30vw, 18vw" className="object-cover" />
              </div>
            </figure>
            <div aria-hidden="true" data-speed="1.8" className="pointer-events-none absolute left-[46%] top-[44%] z-10">
              <SfxBurst className="h-20 w-28 -rotate-6 sm:h-24 sm:w-36">ジジジ</SfxBurst>
            </div>
            <div aria-hidden="true" data-speed="2.2" className="pointer-events-none absolute -top-8 right-[8%] w-20 text-blood sm:w-28">
              <InkSplat seed={21} />
            </div>
          </div>
        </div>

        {/* ---- philosophy ---- */}
        <div data-enso-wrap className="relative mt-28 py-10 lg:mx-[8%]">
          <div aria-hidden="true" className="pointer-events-none absolute -left-6 -top-10 w-56 text-blood/90 sm:w-80">
            <Enso />
          </div>
          <p className="relative font-mono text-[11px] uppercase tracking-[0.3em] text-ink/60">Philosophy · 哲学</p>
          <blockquote className="relative mt-4">
            <p data-quote className="font-display text-[clamp(2.3rem,6vw,6.2rem)] uppercase leading-[0.92]">
              &ldquo;{artist.quote.replace(/\.$/, "")}<span className="text-blood">.</span>&rdquo;
            </p>
            <footer className="mt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-ink/60">Sameer</footer>
          </blockquote>
        </div>

        {/* ---- process ---- */}
        <ol className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {artist.process.map(([n, t, d], i) => (
            <li key={n} data-step className={`relative border-2 border-ink bg-bone p-5 ${i % 2 ? "lg:translate-y-10" : ""}`}>
              <span data-num aria-hidden="true" className="block font-jp text-5xl font-black text-blood">
                {["一", "二", "三", "四"][i]}
              </span>
              <p className="mt-3 font-display text-3xl uppercase leading-none">
                <span className="sr-only">Step {n}: </span>
                {t}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/75">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
