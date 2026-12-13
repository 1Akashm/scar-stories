"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/**
 * Ink-drop cursor companion for fine pointers. The native cursor stays visible;
 * this ring trails it and swells with a label over elements marked data-cursor="VIEW".
 */
export default function Cursor() {
  const ring = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    const el = ring.current;
    gsap.set(el, { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3" });
    let active = null;

    const move = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
      const t = e.target.closest?.("[data-cursor]");
      if (t !== active) {
        active = t;
        const text = t?.getAttribute("data-cursor") || "";
        label.current.textContent = text;
        gsap.to(el, { scale: t ? 1 : 0.28, backgroundColor: t ? "#d42a20" : "rgba(212,42,32,0)", duration: 0.35, ease: "back.out(2)" });
      }
    };
    const show = () => gsap.to(el, { autoAlpha: 1, duration: 0.3 });
    const hide = () => gsap.to(el, { autoAlpha: 0, duration: 0.3 });
    gsap.set(el, { scale: 0.28 });
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerenter", show);
    document.addEventListener("pointerleave", hide);
    show();
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerenter", show);
      document.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div
      ref={ring}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[95] grid h-20 w-20 place-items-center rounded-full border-2 border-blood opacity-0 mix-blend-normal"
    >
      <span ref={label} className="font-mono text-[11px] font-bold uppercase tracking-widest text-bone" />
    </div>
  );
}
