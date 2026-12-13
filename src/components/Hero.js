"use client";
import { useRef } from "react";
import Image from "next/image";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { hero, studio } from "@/data/content";
import { InkSplat } from "./Ink";
import { useScrollTo } from "./SmoothScroll";

/**
 * CHAPTER 00 — THE REVEAL
 * One forearm, photographed on stencil day and again healed. The scene is a real 3D rig:
 * each layer sits at its own translateZ inside a perspective stage, and the pointer
 * rotates the rig, so near layers swing further than far ones. Scrolling finishes the
 * reveal, then the camera dives into the arm and the page floods into Chapter 01.
 */
const LAYERS = {
  back: -520, // sun, screentone, kanji
  name: -240, // SAMEER
  subject: 0, // before / after
  tag: 160, // ART ON SKIN.
  ink: 320, // floating illustrations
};
const z = (v) => ({ transform: `translateZ(${v}px)` });

export default function Hero() {
  const root = useRef(null);
  const panel = useRef(null);
  const handle = useRef(null);
  const state = useRef({ setPos: null, proxy: null, dragging: false });
  const scrollTo = useScrollTo();

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const panelEl = panel.current;

      // one source of truth for the seam: a CSS variable written by GSAP
      const proxy = { pos: 0 };
      const apply = () => {
        panelEl.style.setProperty("--pos", `${proxy.pos}%`);
        handle.current.setAttribute("aria-valuenow", Math.round(proxy.pos));
        handle.current.setAttribute("aria-valuetext", `${Math.round(proxy.pos)}% healed`);
      };
      const setPos = (v, smooth = true) => {
        v = gsap.utils.clamp(0, 100, v);
        if (smooth) gsap.to(proxy, { pos: v, duration: 0.5, ease: "power3.out", overwrite: true, onUpdate: apply });
        else {
          gsap.killTweensOf(proxy);
          proxy.pos = v;
          apply();
        }
      };
      state.current.setPos = setPos;
      state.current.proxy = proxy;

      const mm = gsap.matchMedia();

      mm.add(MQ.reduce, () => {
        proxy.pos = 50;
        apply();
      });

      mm.add(MQ.motion, () => {
        gsap.set(q("[data-reveal]"), { visibility: "visible" });
        const name = SplitText.create(q("[data-name]"), { type: "chars", mask: "chars" });
        const tag = SplitText.create(q("[data-tag]"), { type: "words,chars", mask: "chars" });

        // ---- intro: stamp the name, open the arm, demo the reveal ----
        const intro = gsap.timeline({ delay: 0.15 });
        intro
          .from(q("[data-sun]"), { scale: 0, duration: 1.4, ease: "expo.out" }, 0)
          .from(name.chars, { yPercent: 110, rotate: () => gsap.utils.random(-12, 12), duration: 1.2, stagger: 0.05, ease: "expo.out" }, 0.1)
          .fromTo(panelEl, { clipPath: "polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)" }, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", duration: 1.2, ease: "expo.inOut" }, 0.35)
          .from(tag.chars, { yPercent: -110, duration: 0.9, stagger: 0.025, ease: "expo.out" }, 0.8)
          .from(q("[data-float]"), { autoAlpha: 0, z: -600, rotate: () => gsap.utils.random(-30, 30), duration: 1.4, stagger: 0.1, ease: "expo.out" }, 0.7)
          .from(q("[data-fade]"), { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.06 }, 1.1)
          .to(proxy, { pos: 100, duration: 1.2, ease: "power2.inOut", onUpdate: apply }, 1.2)
          .to(proxy, { pos: 42, duration: 1, ease: "power3.inOut", onUpdate: apply });

        // idle drift on the illustrations so the page breathes
        q("[data-bob]").forEach((el, i) =>
          gsap.to(el, { y: i % 2 ? 14 : -16, rotate: i % 2 ? 3 : -4, duration: 3.4 + i * 0.6, ease: "sine.inOut", yoyo: true, repeat: -1 })
        );

        // ---- pointer: rotate the rig, plus a small extra slide per layer ----
        // Mouse: the rig follows the cursor. Touch: it sways on its own and leans toward the finger,
        // or follows the phone's tilt where the browser reports it, so the depth reads on every device.
        let onMove, onTilt, tick;
        {
          const rig = q("[data-rig]")[0];
          const rx = gsap.quickTo(rig, "rotationX", { duration: 1.1, ease: "power3" });
          const ry = gsap.quickTo(rig, "rotationY", { duration: 1.1, ease: "power3" });
          const slides = q("[data-slide]").map((el) => ({
            k: parseFloat(el.dataset.slide),
            x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }),
            y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }),
          }));
          const aim = (nx, ny) => {
            rx(-ny * 9);
            ry(nx * 13);
            slides.forEach((l) => {
              l.x(nx * l.k);
              l.y(ny * l.k * 0.6);
            });
          };
          if (window.matchMedia(MQ.finePointer).matches) {
            onMove = (e) => aim(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
          } else {
            const clamp = gsap.utils.clamp(-0.5, 0.5);
            let ix = 0;
            let iy = 0;
            let tilted = false;
            onMove = (e) => {
              ix = e.clientX / window.innerWidth - 0.5;
              iy = e.clientY / window.innerHeight - 0.5;
            };
            onTilt = (e) => {
              if (e.gamma == null || e.beta == null) return;
              tilted = true;
              ix = clamp(e.gamma / 50);
              iy = clamp((e.beta - 45) / 50);
            };
            tick = (t) => {
              if (!tilted) {
                ix *= 0.985; // a finger's lean relaxes back to centre
                iy *= 0.985;
              }
              aim(ix * 0.8 + Math.sin(t * 0.55) * 0.32, iy * 0.8 + Math.sin(t * 0.41 + 1.3) * 0.26);
            };
            gsap.ticker.add(tick);
            window.addEventListener("deviceorientation", onTilt, { passive: true });
          }
          window.addEventListener("pointermove", onMove, { passive: true });
        }

        // ---- scroll: heal fully, dive into the arm, flood with ink ----
        const exit = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=140%", scrub: 0.7, pin: true, anticipatePin: 1 },
        });
        const mid = (name.chars.length - 1) / 2;
        exit
          .to(proxy, { pos: 100, ease: "none", duration: 0.3, onUpdate: apply }, 0)
          .to(q("[data-chrome]"), { autoAlpha: 0, duration: 0.15 }, 0)
          .to(name.chars, { xPercent: (i) => (i - mid) * 70, autoAlpha: 0, ease: "power2.in", duration: 0.6 }, 0.1)
          .to(tag.chars, { yPercent: 120, ease: "power2.in", duration: 0.35, stagger: 0.01 }, 0.05)
          .to(q("[data-float]"), { z: 1400, autoAlpha: 0, ease: "power2.in", duration: 0.6, stagger: 0.04 }, 0.1)
          .to(q("[data-subject]"), { z: 900, ease: "power2.in", duration: 0.85 }, 0.2)
          .to(q("[data-sun]"), { scale: 3.2, ease: "power1.in", duration: 0.85 }, 0.2)
          .fromTo(q("[data-flood]"), { clipPath: "circle(0% at 50% 52%)" }, { clipPath: "circle(75% at 50% 52%)", ease: "power2.in", duration: 0.35 }, 0.7)
          .fromTo(q("[data-next]"), { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.25 }, 0.85);

        return () => {
          name.revert();
          tag.revert();
          if (onMove) window.removeEventListener("pointermove", onMove);
          if (onTilt) window.removeEventListener("deviceorientation", onTilt);
          if (tick) gsap.ticker.remove(tick);
        };
      });
    },
    { scope: root }
  );

  // ---- reveal input: hover, drag (touch or mouse) and keyboard ----
  const posFromEvent = (e) => {
    const r = panel.current.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  };
  const onPointerDown = (e) => {
    state.current.dragging = true;
    state.current.setPos?.(posFromEvent(e), false);
  };
  const onPointerMove = (e) => {
    if (e.pointerType === "mouse" || state.current.dragging) state.current.setPos?.(posFromEvent(e), e.pointerType === "mouse" && !state.current.dragging);
  };
  const onPointerUp = () => (state.current.dragging = false);
  const onKey = (e) => {
    const cur = state.current.proxy?.pos ?? 50;
    const step = e.shiftKey ? 20 : 5;
    const map = { ArrowLeft: cur - step, ArrowDown: cur - step, ArrowRight: cur + step, ArrowUp: cur + step, Home: 0, End: 100 };
    if (e.key in map) {
      e.preventDefault();
      state.current.setPos?.(map[e.key]);
    }
  };

  const f = hero.floaters;

  return (
    <section id="reveal" ref={root} aria-label="Chapter 00, The Reveal" className="relative h-[100svh] min-h-[600px] overflow-hidden bg-ink text-paper">
      <h1 className="sr-only">Sameer, tattoo artist at {studio.name}: art on skin</h1>

      {/* the stage: perspective camera; the rig holds every depth layer */}
      <div className="absolute inset-0 [perspective:1200px] [perspective-origin:50%_45%]">
        <div data-rig className="absolute inset-0 [transform-style:preserve-3d]">
          {/* L0 background: sun, screentone, speed lines, kanji */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-[-30%] [transform-style:preserve-3d]" style={z(LAYERS.back)}>
            <div className="speedlines absolute inset-0 text-smoke opacity-70" />
            <div className="halftone-lg halftone-radial absolute inset-0 text-charcoal" />
            <div className="absolute inset-0 grid place-items-center">
              <div data-sun className="aspect-square w-[min(80vw,62svh)] rounded-full bg-blood" />
            </div>
            <p className="absolute right-[24%] top-[26%] font-jp text-[clamp(8rem,20vw,22rem)] font-black leading-none text-ink/50">彫</p>
          </div>

          {/* L1 the name, behind the arm */}
          <div aria-hidden="true" data-slide="-14" className="pointer-events-none absolute inset-x-0 top-[17svh] flex justify-center sm:top-[9svh]" style={z(LAYERS.name)}>
            <p data-name className="whitespace-nowrap font-display text-[clamp(6rem,27vw,30rem)] uppercase leading-[0.8] tracking-[-0.02em] text-paper">
              Sameer
            </p>
          </div>

          {/* L2 the subject: stencil → healed */}
          <div data-subject className="absolute inset-0 grid place-items-center" style={z(LAYERS.subject)}>
            <div
              ref={panel}
              data-reveal
              data-cursor="DRAG"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={onPointerUp}
              style={{ "--pos": "50%", aspectRatio: `${hero.after.w} / ${hero.after.h}` }}
              className="relative mt-[22svh] h-[54svh] max-h-[820px] rotate-[-3deg] cursor-ew-resize touch-pan-y select-none bg-ink panel-border sm:mt-[30svh] sm:h-[62svh]"
            >
              <Image src={hero.before.src} alt={hero.before.alt} width={hero.before.w} height={hero.before.h} priority sizes="(max-width: 640px) 70vw, 32vw" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
              <div className="absolute inset-0" style={{ clipPath: "inset(0 calc(100% - var(--pos)) 0 0)" }}>
                <Image src={hero.after.src} alt={hero.after.alt} width={hero.after.w} height={hero.after.h} priority sizes="(max-width: 640px) 70vw, 32vw" className="h-full w-full object-cover" draggable={false} />
              </div>
              <div aria-hidden="true" className="halftone pointer-events-none absolute inset-0 text-ink/20 mix-blend-multiply" />

              <span data-fade className="pointer-events-none absolute left-2 top-2 z-10 whitespace-nowrap bg-paper px-2 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink sm:text-[11px]">
                墨 · Healed
              </span>
              <span data-fade className="pointer-events-none absolute right-2 top-12 z-10 whitespace-nowrap sm:top-14 bg-blood px-2 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-bone sm:text-[11px]">
                下絵 · Stencil
              </span>

              {/* seam + handle */}
              <div className="pointer-events-none absolute inset-y-0" style={{ left: "var(--pos)" }}>
                <div className="absolute inset-y-0 -left-px w-[3px] bg-paper shadow-[0_0_0_1px_#0a0a0a]" />
                <button
                  ref={handle}
                  type="button"
                  role="slider"
                  aria-label="Before and after: drag or use arrow keys. Left shows the healed tattoo, right shows the stencil"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={50}
                  aria-valuetext="50% healed"
                  onKeyDown={onKey}
                  className="pointer-events-auto absolute top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blood text-bone shadow-[3px_3px_0_0_#0a0a0a]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                    <path d="M9 6l-5 6 5 6M15 6l5 6-5 6" fill="none" stroke="currentColor" strokeWidth="2.4" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* L3 the tagline, in front of the arm */}
          <div aria-hidden="true" data-slide="10" className="pointer-events-none absolute inset-x-[8%] bottom-[16svh] sm:bottom-[11svh]" style={z(LAYERS.tag)}>
            <p data-tag className="font-display text-[clamp(2.4rem,8vw,8rem)] uppercase leading-[0.85] tracking-tight">
              <span className="text-outline-paper">Art on</span> <span className="text-blood">skin.</span>
            </p>
          </div>

          {/* L4 floating manga ink, nearest the camera */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]" style={z(LAYERS.ink)}>
            <div data-float className="absolute -left-[4%] top-[34%] w-[26vw] max-w-[340px] sm:left-[3%] sm:w-[19vw]">
              <div data-bob>
                <Image src={f.dragon.src} alt="" width={f.dragon.w} height={f.dragon.h} sizes="20vw" className="h-auto w-full -scale-x-100 opacity-90" />
              </div>
            </div>
            <div data-float className="absolute -right-[3%] top-[12%] hidden w-[11vw] max-w-[180px] sm:block">
              <div data-bob>
                <Image src={f.koi.src} alt="" width={f.koi.w} height={f.koi.h} sizes="12vw" className="h-auto w-full rotate-12 opacity-80" />
              </div>
            </div>
            <div data-float className="absolute bottom-[4%] right-[6%] w-[22vw] max-w-[300px] sm:right-[16%] sm:w-[15vw]">
              <div data-bob>
                <Image src={f.sun.src} alt="" width={f.sun.w} height={f.sun.h} sizes="16vw" className="h-auto w-full" />
              </div>
            </div>
            <div data-float className="absolute left-[18%] top-[9%] hidden w-[8vw] max-w-[120px] lg:block">
              <div data-bob>
                <Image src={f.compass.src} alt="" width={f.compass.w} height={f.compass.h} sizes="8vw" className="h-auto w-full -rotate-12 opacity-70" />
              </div>
            </div>
            <div data-float className="absolute left-[30%] top-[62%] w-14 text-blood sm:w-20">
              <InkSplat seed={3} />
            </div>
            <div data-float className="absolute right-[30%] top-[16%] w-10 text-paper sm:w-14">
              <InkSplat seed={8} drips={false} />
            </div>
          </div>
        </div>
      </div>

      {/* chrome: flat, outside the rig so it stays readable. The intro animates [data-fade],
          the scroll exit fades the [data-chrome] wrapper, so the two never fight over one property. */}
      <div data-chrome className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto">
      <div data-fade className="absolute left-4 top-20 font-mono text-[11px] uppercase tracking-[0.2em] text-paper sm:left-8 sm:top-24">
        <p className="flex items-center gap-3">
          <span className="bg-blood px-1.5 py-0.5 text-bone">CH.00</span> The Reveal
        </p>
        <p className="mt-2 hidden max-w-[16rem] normal-case tracking-normal text-ash sm:block">
          The same forearm on stencil day and healed. Drag the seam, or use the arrow keys.
        </p>
      </div>
      <p data-fade className="vertical-rl absolute right-4 top-24 hidden font-jp text-sm tracking-[0.5em] text-paper/70 sm:block">
        サミール · {studio.jp}
      </p>
      <button
        data-fade
        type="button"
        onClick={() => scrollTo("#art")}
        className="absolute bottom-5 right-4 flex min-h-11 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-paper sm:bottom-8 sm:right-8"
      >
        <span className="relative block h-10 w-6 rounded-full border-2 border-paper/70">
          <span className="absolute left-1/2 top-1.5 block h-2 w-1 -translate-x-1/2 animate-[scrollcue_1.8s_ease-in-out_infinite] rounded-full bg-blood" />
        </span>
        <span>Scroll · 第一章</span>
      </button>
      </div>

      {/* ink flood + next chapter stamp, used only by the scroll exit */}
      <div data-flood aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center bg-ink [clip-path:circle(0%_at_50%_52%)]">
        <div data-next className="text-center opacity-0">
          <p className="font-jp text-6xl font-black text-blood sm:text-8xl">第一章</p>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.4em] text-paper">The Art</p>
        </div>
      </div>
    </section>
  );
}
