// Decorative ink pieces drawn in SVG: deterministic (seeded) so SSR and client markup match.

const r2 = (v) => Math.round(v * 100) / 100;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** Organic ink splatter: a core blob, satellite droplets and a couple of drips, roughened by a turbulence filter. */
export function InkSplat({ seed = 1, className = "", color = "currentColor", drips = true }) {
  const r = rng(seed * 9973);
  const id = `ink-${seed}`;
  const blobs = [];
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 22;
    blobs.push({ cx: r2(100 + Math.cos(a) * d), cy: r2(100 + Math.sin(a) * d), r: r2(18 + r() * 22) });
  }
  const drops = [];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2;
    const d = 55 + r() * 40;
    drops.push({ cx: r2(100 + Math.cos(a) * d), cy: r2(100 + Math.sin(a) * d), r: r2(1.5 + r() * 6) });
  }
  const runs = drips
    ? [0, 1].map(() => {
        const x = 80 + r() * 40;
        return { x: r2(x), len: r2(30 + r() * 50), w: r2(3 + r() * 5) };
      })
    : [];
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden="true" focusable="false">
      <defs>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="16" />
        </filter>
      </defs>
      <g fill={color} filter={`url(#${id})`}>
        {blobs.map((b, i) => (
          <circle key={i} {...b} />
        ))}
        {drops.map((b, i) => (
          <circle key={`d${i}`} {...b} />
        ))}
        {runs.map((d, i) => (
          <g key={`r${i}`}>
            <rect x={d.x - d.w / 2} y={110} width={d.w} height={d.len + 20} rx={d.w / 2} />
            <circle cx={d.x} cy={130 + d.len} r={d.w * 0.9} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Zen ensō brush circle. pathLength=1 so GSAP can draw it with strokeDashoffset. */
export function Enso({ className = "", strokeClass = "" }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <filter id="enso-rough">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
      </defs>
      <path
        className={strokeClass}
        data-enso
        pathLength="1"
        d="M150 52 C 120 25, 62 28, 40 70 C 20 110, 40 160, 92 170 C 140 178, 178 140, 172 96 C 168 70, 156 60, 140 56"
        fill="none"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinecap="round"
        filter="url(#enso-rough)"
      />
    </svg>
  );
}

/** Red hanko seal stamp with the studio mark. */
export function Hanko({ className = "", text = "傷物" }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Scar and Stories seal">
      <defs>
        <filter id="hanko-rough">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.5" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter="url(#hanko-rough)">
        <rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="#d42a20" strokeWidth="7" />
        <text x="50" y="47" textAnchor="middle" fontSize="34" fontFamily="var(--font-jp)" fontWeight="900" fill="#d42a20">
          {text[0]}
        </text>
        <text x="50" y="83" textAnchor="middle" fontSize="34" fontFamily="var(--font-jp)" fontWeight="900" fill="#d42a20">
          {text[1]}
        </text>
      </g>
    </svg>
  );
}

/** A small manga sound-effect / onomatopoeia burst. */
export function SfxBurst({ className = "", children }) {
  return (
    <div className={`relative inline-grid place-items-center ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full">
        <polygon
          points="100,4 118,40 160,14 148,52 196,52 158,76 190,112 140,96 132,136 100,104 68,136 60,96 10,112 42,76 4,52 52,52 40,14 82,40"
          fill="var(--color-bone)"
          stroke="var(--color-ink)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative font-jp text-xl font-black text-ink">{children}</span>
    </div>
  );
}
