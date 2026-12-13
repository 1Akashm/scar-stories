"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const LenisContext = createContext(null);

/** Scroll to a selector or element: uses Lenis when active, native otherwise. */
export function useScrollTo() {
  const lenis = useContext(LenisContext);
  return (target, opts = {}) => {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
    else el.scrollIntoView({ behavior: "auto", block: "start" });
  };
}

export default function SmoothScroll({ children }) {
  const [lenis, setLenis] = useState(null);
  const tickRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const instance = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
    // Lenis drives ScrollTrigger; GSAP's ticker drives Lenis, so both share one RAF.
    instance.on("scroll", ScrollTrigger.update);
    tickRef.current = (time) => instance.raf(time * 1000);
    gsap.ticker.add(tickRef.current);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);

    return () => {
      gsap.ticker.remove(tickRef.current);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

export function useLenis() {
  return useContext(LenisContext);
}
