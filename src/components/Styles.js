"use client";
import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { useMediaQuery } from "@/lib/hooks";
import { styles } from "@/data/content";
import ChapterTitle from "./ChapterTitle";
import { SfxBurst } from "./Ink";
import { useScrollTo } from "./SmoothScroll";

/**
 * CHAPTER 03 — THE STYLE
 * Seven styles, seven different page designs: a hanging scroll, a black slab, a hairline
 * sheet, a cinema frame, a sticker, a three-panel manga page and a sheet of tracing paper.
 * The chapter pins and scroll drives the pages sideways on every screen size ("wide" layout on
 * desktop, "narrow" on tablets and phones). With reduced motion the pages simply stack.
 */
export default function Styles() {
  const root = useRef(null);
  const track = useRef(null);
  const motion = useMediaQuery(MQ.motion);
  const desktop = useMediaQuery(MQ.desktop);
  const horizontal = motion;
  const mode = !motion ? "stack" : desktop ? "wide" : "narrow";
  const scrollTo = useScrollTo();

  const pick = (id) => (e) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("pick-style", { detail: id }));
    scrollTo("#enquiry");
  };

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      // shared per-page choreography; `at` builds the trigger for either layout
      const choreograph = (at) => {
        q("[data-spread]").forEach((spread) => {
          const tl = gsap.timeline({ scrollTrigger: at(spread) });
          const all = (sel) => [...spread.querySelectorAll(sel)];
          // only animate what this page design actually contains
          const from = (sel, vars, pos) => all(sel).length && tl.from(all(sel), vars, pos);
          const frame = spread.querySelector("[data-frame]");
          if (frame) tl.fromTo(frame, { clipPath: frame.dataset.from }, { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", duration: 1.1, ease: "expo.inOut" }, 0);
          from("[data-copy] > *", { y: 36, autoAlpha: 0, stagger: 0.07, duration: 0.7 }, 0.3);
          from("[data-draw]", { scaleX: 0, duration: 0.9, stagger: 0.1, ease: "expo.inOut" }, 0.2);
          from("[data-pop]", { scale: 0, rotate: -20, duration: 0.6, stagger: 0.08, ease: "back.out(2.2)" }, 0.6);
          from("[data-cell]", { clipPath: "inset(0 0 100% 0)", stagger: 0.14, duration: 0.6, ease: "expo.out" }, 0.1);
          from("[data-scroll]", { scaleY: 0, transformOrigin: "top center", duration: 1.2, ease: "expo.inOut" }, 0);
          from("[data-tracing]", { rotate: -10, x: 60, autoAlpha: 0, duration: 1, ease: "expo.out" }, 0.5);
          const sweep = spread.querySelector("[data-sweep]");
          if (sweep) tl.fromTo(sweep, { xPercent: -120 }, { xPercent: 420, duration: 1.6, ease: "power2.inOut" }, 0.4);
        });
      };

      mm.add(MQ.motion, () => {
        if (mode === "stack") return; // layout not switched yet
        const distance = () => track.current.scrollWidth - window.innerWidth;
        const slide = gsap.to(track.current, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        choreograph((spread) => ({ trigger: spread, containerAnimation: slide, start: "left 82%", toggleActions: "play none none reverse" }));
        // in-page parallax while the track slides
        q("[data-drift]").forEach((el) => {
          const k = parseFloat(el.dataset.drift);
          gsap.fromTo(el, { xPercent: k * 10 }, { xPercent: -k * 10, ease: "none", scrollTrigger: { trigger: el.closest("[data-spread]"), containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
        });
      });

    },
    { scope: root, dependencies: [mode], revertOnUpdate: true }
  );

  return (
    <section id="style" ref={root} aria-label="Chapter 03, The Style" className="relative overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="halftone-lg halftone-radial absolute inset-0 text-charcoal" />
      <div ref={track} className={`relative ${horizontal ? "flex h-[100svh] w-max items-center gap-[12vw] pl-6 pr-[8vw] sm:pl-12 lg:gap-[7vw] lg:pl-40 lg:pr-[10vw]" : "flex flex-col gap-28 px-5 py-28 sm:px-10"}`}>
        <div className={horizontal ? "w-[84vw] shrink-0 sm:w-[60vw] lg:w-[46vw]" : ""}>
          <ChapterTitle number="03" kanji="第三章" title="The Style" kicker="Seven ways to wear a story" />
          <p className="mt-6 max-w-md text-base leading-relaxed text-paper/75 sm:text-lg">
            Sameer works across seven styles, and the best pieces borrow from two. Pick a page and the booking form starts there.
          </p>
          {horizontal && (
            <p className="mt-10 flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.3em] text-ash">
              Keep scrolling <span className="block h-px w-24 bg-blood" /> 頁をめくる
            </p>
          )}
        </div>

        {styles.map((s) => {
          const Variant = VARIANTS[s.id];
          return (
            <article key={s.id} data-spread aria-labelledby={`style-${s.id}`} className="group relative shrink-0">
              <Variant s={s} mode={mode} cta={<Cta s={s} onClick={pick(s.id)} />} />
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- shared pieces ---------- */

function Cta({ s, onClick, dark = false }) {
  return (
    <a
      href="#book"
      onClick={onClick}
      data-cursor="BOOK"
      className={`mt-7 inline-flex min-h-11 items-center gap-3 border-2 px-5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${
        dark ? "border-ink text-ink hover:bg-ink hover:text-paper" : "border-paper hover:border-blood hover:bg-blood"
      }`}
    >
      Book {s.name}
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </a>
  );
}

function Title({ s, className = "", outline = false }) {
  return (
    <>
      <p aria-hidden="true" className={`font-display text-[clamp(2.75rem,7vw,7rem)] leading-none opacity-60 ${outline ? "text-outline" : "text-outline-paper"}`}>
        {s.n}
      </p>
      <h3 id={`style-${s.id}`} className={`font-display text-[clamp(2.4rem,5.4vw,6rem)] uppercase leading-[0.85] ${className}`}>
        {s.name}
      </h3>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] opacity-60">
        {s.jp} · {s.romaji}
      </p>
    </>
  );
}

function Art({ img, alt, sizes, className = "", contain = "p-[8%]" }) {
  return (
    <Image
      src={img.src}
      alt={alt}
      fill
      sizes={sizes}
      className={`${img.fit === "cover" ? "object-cover" : `object-contain ${contain}`} transition-transform duration-700 ease-[var(--ease-ink)] group-hover:scale-[1.05] ${className}`}
    />
  );
}

const box = (wide, h, w) => (wide ? { height: h, width: w } : undefined);

/* ---------- 01 Japanese / Irezumi: a hanging scroll over a wave field ---------- */
function Japanese({ s, mode, cta }) {
  const wide = mode === "wide";
  const narrow = mode === "narrow";
  return (
    <div className={narrow ? "relative flex w-[min(84vw,520px)] flex-col items-center gap-6" : `relative grid items-center gap-10 ${wide ? "grid-cols-[auto_24rem]" : "md:grid-cols-[auto_1fr]"}`}>
      <div className="relative mx-auto" style={wide ? { height: "80svh" } : narrow ? { height: "42svh" } : undefined}>
        <svg aria-hidden="true" className="absolute -inset-x-[30%] bottom-[-6%] h-[40%] w-[160%] text-blood/30" viewBox="0 0 160 40" preserveAspectRatio="none">
          <defs>
            <pattern id="seigaiha" width="16" height="8" patternUnits="userSpaceOnUse">
              {[7, 5, 3].map((r) => (
                <path key={r} d={`M${8 - r} 8 a${r} ${r} 0 0 1 ${r * 2} 0`} fill="none" stroke="currentColor" strokeWidth="0.6" />
              ))}
              {[7, 5, 3].map((r) => (
                <path key={`b${r}`} d={`M${-r} 4 a${r} ${r} 0 0 1 ${r * 2} 0 M${16 - r} 4 a${r} ${r} 0 0 1 ${r * 2} 0`} fill="none" stroke="currentColor" strokeWidth="0.6" />
              ))}
            </pattern>
          </defs>
          <rect width="160" height="40" fill="url(#seigaiha)" />
        </svg>
        <div aria-hidden="true" data-drift="1" className="absolute -left-[25%] top-[8%] aspect-square w-[70%] rounded-full bg-blood" />
        {/* the scroll: wooden rods top and bottom, the art hung between */}
        <div data-scroll className="relative flex h-full flex-col items-center" style={mode === "stack" ? { height: "70svh" } : undefined}>
          <div className="h-3 w-[calc(100%+2.5rem)] rounded-full bg-[#3a2a1e] shadow-[0_3px_0_#0a0a0a]" />
          <div className="relative aspect-[9/16] h-full max-h-[calc(100%-1.5rem)] border-x-[10px] border-[#e9dcc6] bg-bone shadow-[12px_12px_0_0_#0a0a0a]">
            <div className="relative h-full overflow-hidden">
              <Art img={s.img} alt={s.alt} sizes="(max-width: 1024px) 60vw, 30vw" />
            </div>
          </div>
          <div className="h-4 w-[calc(100%+3rem)] rounded-full bg-[#3a2a1e] shadow-[0_3px_0_#0a0a0a]" />
        </div>
        <p aria-hidden="true" className={`vertical-rl absolute top-10 font-jp font-black leading-none text-paper ${narrow ? "-left-14 text-5xl" : "-left-20 text-[clamp(3rem,5vw,5.5rem)]"}`}>
          {s.jp}
        </p>
      </div>
      <div data-copy>
        <Title s={s} />
        <p className="mt-5 max-w-sm text-base leading-relaxed text-paper/80 sm:text-lg">{s.line}</p>
        {cta}
      </div>
    </div>
  );
}

/* ---------- 02 Blackwork: the page goes solid ---------- */
function Blackwork({ s, mode, cta }) {
  const narrow = mode === "narrow";
  return (
    <div
      className={`relative bg-paper text-ink ${narrow ? "flex w-[min(86vw,600px)] flex-col" : "grid items-stretch md:grid-cols-[1fr_1.1fr]"}`}
      style={box(mode === "wide", "82svh", "min(72vw, 1120px)")}
    >
      <div data-copy className={`relative z-10 flex flex-col justify-end bg-ink text-paper ${narrow ? "overflow-hidden p-6" : "p-8 sm:p-10"}`}>
        <p aria-hidden="true" className="pointer-events-none absolute -top-6 left-4 font-jp text-[clamp(10rem,18vw,20rem)] font-black leading-none text-charcoal">
          墨
        </p>
        <div className="relative">
          <Title s={s} />
          <p className="mt-5 max-w-sm text-base leading-relaxed text-paper/80 sm:text-lg">{s.line}</p>
          {cta}
        </div>
      </div>
      <div data-frame data-from="polygon(0 0, 0 0, 0 100%, 0 100%)" className={`relative overflow-hidden border-ink bg-white ${narrow ? "order-first h-[38svh] border-[10px]" : "min-h-[60svh] border-[14px]"}`}>
        {/* stipple gradient: blackwork's signature shading */}
        <div aria-hidden="true" className="halftone-lg absolute inset-0 text-ink [mask-image:linear-gradient(0deg,#000,transparent_60%)]" />
        <div data-drift="-0.8" className="absolute inset-[-6%]">
          <Art img={s.img} alt={s.alt} sizes="(max-width: 1024px) 90vw, 36vw" className="mix-blend-multiply" />
        </div>
      </div>
    </div>
  );
}

/* ---------- 03 Fine Line: hairlines, air and a needle gauge ---------- */
function FineLine({ s, mode, cta }) {
  const narrow = mode === "narrow";
  return (
    <div
      className={narrow ? "relative flex w-[min(84vw,520px)] flex-col gap-10" : "relative grid items-center gap-12 md:grid-cols-[1fr_1fr]"}
      style={box(mode === "wide", "70svh", "min(64vw, 980px)")}
    >
      <div className={`relative mx-auto aspect-square ${narrow ? "w-[min(100%,34svh)]" : "w-full max-w-[460px]"}`}>
        <span data-draw aria-hidden="true" className="absolute inset-x-[-12%] top-0 h-px origin-left bg-paper/60" />
        <span data-draw aria-hidden="true" className="absolute inset-x-[-12%] bottom-0 h-px origin-right bg-paper/60" />
        <span aria-hidden="true" className="absolute inset-y-[-12%] left-0 w-px bg-paper/30" />
        <span aria-hidden="true" className="absolute inset-y-[-12%] right-0 w-px bg-paper/30" />
        <div className="absolute inset-[10%] overflow-hidden rounded-full bg-white">
          <Art img={s.img} alt={s.alt} sizes="(max-width: 1024px) 70vw, 26vw" contain="p-[10%]" />
        </div>
        <p aria-hidden="true" className="absolute -bottom-8 left-0 font-mono text-[10px] uppercase tracking-[0.3em] text-ash">
          fig. 03 — 1RL · 0.25 mm
        </p>
      </div>
      <div data-copy>
        <Title s={s} className="font-normal tracking-wide" />
        {/* needle gauge: line weights from fine to bold */}
        <div aria-hidden="true" className="mt-6 flex max-w-xs flex-col gap-2">
          {[1, 2, 3, 5].map((w, i) => (
            <span key={w} data-draw className="block origin-left bg-paper" style={{ height: w, width: `${100 - i * 14}%` }} />
          ))}
        </div>
        <p className="mt-6 max-w-sm text-base leading-relaxed text-paper/80 sm:text-lg">{s.line}</p>
        {cta}
      </div>
    </div>
  );
}

/* ---------- 04 Realism: a letterboxed cinema frame with a passing light ----------
   The art is a tall portrait, so it is shown whole (contain) on the "screen", with a blurred,
   zoomed copy of itself filling the widescreen frame behind it, like a pillarboxed film. */
function Realism({ s, mode, cta }) {
  const horizontal = mode === "wide";
  const narrow = mode === "narrow";
  const art = (
    <>
      <div aria-hidden="true" className="absolute inset-[-10%] scale-110 opacity-50 blur-2xl grayscale">
        <Image src={s.img.src} alt="" fill sizes="30vw" className="object-cover" />
      </div>
      <div className={`absolute inset-y-[9%] bg-white ${horizontal ? "left-[6%] w-[40%]" : narrow ? "left-1/2 w-[54%] -translate-x-1/2" : "left-1/2 w-[46%] -translate-x-1/2"}`}>
        <div data-drift="0.6" className="absolute inset-0 grayscale contrast-125">
          <Art img={s.img} alt={s.alt} sizes="(max-width: 1024px) 50vw, 30vw" contain="p-[4%]" />
        </div>
      </div>
    </>
  );
  return (
    <div className={narrow ? "relative w-[min(88vw,620px)]" : "relative"} style={box(horizontal, "84svh", "min(80vw, 1280px)")}>
      <div data-frame data-from="inset(50% 0 50% 0)" className={`relative overflow-hidden bg-ink ${horizontal ? "h-full" : narrow ? "h-[44svh]" : "aspect-[16/10]"}`}>
        {art}
        <div aria-hidden="true" data-sweep className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-paper/25 to-transparent mix-blend-screen" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[9%] bg-ink" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[9%] bg-ink" />
        <p aria-hidden="true" className="absolute left-4 top-[2.5%] font-mono text-[10px] uppercase tracking-[0.3em] text-ash">REC ● 04 · 写実</p>
        <p aria-hidden="true" className="absolute bottom-[2.5%] right-4 font-mono text-[10px] uppercase tracking-[0.3em] text-ash">16:9 · B&amp;W · ISO 400</p>
      </div>
      {/* in the sideways layout the copy sits on the screen's right half, always inside the frame */}
      <div
        data-copy
        className={
          horizontal
            ? "absolute right-[5%] top-1/2 w-[min(26rem,42%)] -translate-y-1/2 border-2 border-paper bg-ink/90 p-6"
            : `relative mx-auto -mt-10 border-2 border-paper bg-ink ${narrow ? "w-[92%] p-5" : "w-[min(26rem,92%)] p-6"}`
        }
      >
        <Title s={s} />
        <p className="mt-4 text-base leading-relaxed text-paper/80">{s.line}</p>
        {cta}
      </div>
    </div>
  );
}

/* ---------- 05 Neo Traditional: a peeled sticker on a starburst ---------- */
function NeoTrad({ s, mode, cta }) {
  const narrow = mode === "narrow";
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const b = a + Math.PI / 18;
    const r2 = (v) => Math.round(v * 100) / 100;
    return `M50 50 L${r2(50 + Math.cos(a) * 80)} ${r2(50 + Math.sin(a) * 80)} L${r2(50 + Math.cos(b) * 80)} ${r2(50 + Math.sin(b) * 80)} Z`;
  });
  return (
    <div
      className={narrow ? "relative flex w-[min(84vw,520px)] flex-col gap-6" : "relative grid items-center gap-10 md:grid-cols-[1.1fr_1fr]"}
      style={box(mode === "wide", "80svh", "min(70vw, 1080px)")}
    >
      <div className={`relative mx-auto aspect-square ${narrow ? "w-[min(100%,42svh)]" : "w-full max-w-[620px]"}`}>
        <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-[#f2b134] transition-transform duration-[2s] ease-out group-hover:rotate-45">
          {rays.map((d, i) => (
            <path key={i} d={d} fill="currentColor" opacity={0.9} />
          ))}
        </svg>
        <div data-pop className="absolute inset-[14%] rotate-[-5deg] overflow-hidden rounded-[2.5rem] border-[6px] border-paper bg-ink shadow-[10px_10px_0_0_#0a0a0a] outline outline-[3px] outline-ink transition-transform duration-500 group-hover:rotate-0">
          <Art img={s.img} alt={s.alt} sizes="(max-width: 1024px) 80vw, 30vw" />
          <div aria-hidden="true" className="absolute -right-6 -top-6 h-20 w-20 rotate-45 bg-paper shadow-[-4px_4px_0_#0a0a0a]" />
        </div>
        <span data-pop aria-hidden="true" className="absolute bottom-[4%] left-[2%] rotate-[-8deg] bg-blood px-3 py-1 font-display text-2xl uppercase text-paper shadow-[4px_4px_0_#0a0a0a]">
          Bold!
        </span>
      </div>
      <div data-copy>
        <Title s={s} className="text-[#f2b134]" />
        <p className="mt-5 max-w-sm text-base leading-relaxed text-paper/80 sm:text-lg">{s.line}</p>
        {cta}
      </div>
    </div>
  );
}

/* ---------- 06 Anime / Manga: a manga page, the full artwork in a tall panel ----------
   Main panel shows the whole piece over speed lines; the two small panels are deliberate
   close-ups (head and lower scene), like a manga zooming in on details. */
const MANGA_GRID = {
  wide: { grid: "grid-cols-6 grid-rows-6", main: "col-span-3 row-span-6", a: "col-span-2 row-span-3", b: "col-span-1 row-span-3", copy: "col-span-3 row-span-3" },
  narrow: { grid: "grid-cols-6 grid-rows-[minmax(0,3fr)_minmax(0,1.1fr)_auto]", main: "col-span-6", a: "col-span-3", b: "col-span-3", copy: "col-span-6" },
  stack: {
    grid: "min-h-[110svh] grid-cols-6 grid-rows-[repeat(6,minmax(0,1fr))] md:min-h-[90svh]",
    main: "col-span-6 row-span-3 md:col-span-3 md:row-span-6",
    a: "col-span-3 row-span-1 md:col-span-2 md:row-span-3",
    b: "col-span-3 row-span-1 md:col-span-1 md:row-span-3",
    copy: "col-span-6 row-span-2 md:col-span-3 md:row-span-3",
  },
};

function Manga({ s, mode, cta }) {
  const cell = "relative overflow-hidden border-[4px] border-ink bg-bone";
  const g = MANGA_GRID[mode];
  const size = mode === "wide" ? { height: "84svh", width: "min(74vw, 1160px)" } : mode === "narrow" ? { height: "80svh", width: "min(88vw, 600px)" } : undefined;
  return (
    <div className="relative bg-paper p-3 text-ink sm:p-4" style={size}>
      <div className={`grid h-full gap-2 sm:gap-3 ${g.grid}`}>
        <div data-cell className={`${cell} ${g.main} [clip-path:polygon(0_0,100%_0,94%_100%,0_100%)]`}>
          <div aria-hidden="true" className="speedlines absolute inset-0 text-ink/45" />
          <Image src={s.img.src} alt={s.alt} fill sizes="(max-width: 1024px) 90vw, 35vw" className="object-contain p-[4%] mix-blend-multiply transition-transform duration-700 group-hover:scale-105" />
        </div>
        <div data-cell className={`${cell} ${g.a}`}>
          <Image src={s.img.src} alt="" fill sizes="25vw" className="scale-[1.6] object-cover object-[55%_12%]" />
        </div>
        <div data-cell className={`${cell} ${g.b} bg-ink`}>
          <Image src={s.img.src} alt="" fill sizes="15vw" className="scale-[1.3] object-cover object-[40%_75%] grayscale invert" />
          <div aria-hidden="true" className="halftone absolute inset-0 text-blood/60 mix-blend-screen" />
        </div>
        <div data-copy className={`${g.copy} flex flex-col justify-center border-[4px] border-ink bg-bone px-5 py-4`}>
          <h3 id={`style-${s.id}`} className="font-display text-[clamp(2.2rem,4vw,4.2rem)] uppercase leading-[0.85]">
            <span className="text-outline">{s.n}</span> {s.name}
          </h3>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/80 sm:text-base">{s.line}</p>
          <div>{cta && <Cta s={s} onClick={cta.props.onClick} dark />}</div>
        </div>
      </div>
      <div data-pop aria-hidden="true" className="absolute -right-6 top-[18%] sm:-right-10">
        <SfxBurst className="h-24 w-32 rotate-6 sm:h-28 sm:w-40">ドン</SfxBurst>
      </div>
      <p aria-hidden="true" className="vertical-rl absolute -left-10 top-6 hidden font-jp text-4xl font-black text-paper lg:block">
        {s.jp}
      </p>
    </div>
  );
}

/* ---------- 07 Custom: tracing paper over a drafting grid ---------- */
function Custom({ s, mode, cta }) {
  const narrow = mode === "narrow";
  return (
    <div
      className={`relative bg-[#f3efe6] text-ink ${narrow ? "flex w-[min(88vw,600px)] flex-col gap-8 p-5 sm:p-8" : "grid items-center gap-10 p-6 md:grid-cols-[1.2fr_1fr] sm:p-10"}`}
      style={{
        ...box(mode === "wide", "82svh", "min(76vw, 1200px)"),
        backgroundImage: "linear-gradient(rgba(10,10,10,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(10,10,10,.08) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      <div className={narrow ? "relative h-[38svh]" : "relative h-full min-h-[56svh]"}>
        <div data-frame data-from="polygon(0 0, 100% 0, 100% 0, 0 0)" className="absolute inset-y-0 left-0 w-[62%] border-2 border-ink bg-bone">
          <Image src={s.img.src} alt={s.alt} fill sizes="(max-width: 1024px) 55vw, 28vw" className="object-contain p-3" />
        </div>
        {/* tracing paper: the second drawing lies over the first */}
        <div data-tracing className="absolute bottom-[-4%] right-0 w-[52%] rotate-3 border border-ink/30 bg-white/60 p-2 shadow-[8px_8px_0_rgba(10,10,10,.85)] backdrop-blur-[1px] transition-transform duration-700 group-hover:rotate-0 group-hover:-translate-y-3">
          <div className="relative aspect-[736/1341]">
            <Image src={s.second.src} alt={s.second.alt} fill sizes="(max-width: 1024px) 45vw, 22vw" className="object-contain opacity-85" />
          </div>
        </div>
        <span data-pop aria-hidden="true" className="absolute left-[54%] top-[4%] grid h-20 w-20 rotate-12 place-items-center rounded-full border-[3px] border-blood text-center font-mono text-[10px] font-bold uppercase leading-tight tracking-[0.15em] text-blood">
          One
          <br />
          of one
        </span>
      </div>
      <div data-copy>
        <Title s={s} outline />
        <p className="mt-5 max-w-sm text-base leading-relaxed text-ink/80 sm:text-lg">{s.line}</p>
        {cta && <Cta s={s} onClick={cta.props.onClick} dark />}
      </div>
    </div>
  );
}

const VARIANTS = { japanese: Japanese, blackwork: Blackwork, fineline: FineLine, realism: Realism, neotrad: NeoTrad, manga: Manga, custom: Custom };
