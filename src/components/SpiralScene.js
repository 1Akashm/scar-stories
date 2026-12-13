"use client";
import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * A helix tunnel of artworks. The camera flies down the axis; each card sits on the helix
 * at its own radius, tilt, scale and depth. As the camera reaches a card, the card swings
 * in to the centre line to be read (zoom-through), then peels away past the lens.
 */
const W = 1.6; // card width
const H = 2.25; // card height
const DZ = 4.2; // depth between cards
const STEP = 1.05; // radians around the helix per card
const RADIUS = 2.5; // helix radius
const FOCUS = 4.4; // camera-to-card distance when a card is "in focus"
const BEND = 5; // page curl radius

const vertex = /* glsl */ `
  uniform float uHover;
  uniform float uTime;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec3 p = position;
    float d = distance(uv, vec2(0.5));
    p.z += sin(d * 14.0 - uTime * 3.2) * 0.04 * uHover;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uImg;
  uniform float uPlane;
  uniform float uFit;
  uniform float uHover;
  uniform float uFocus;
  uniform float uAlpha;
  uniform float uInk;
  uniform float uTime;
  uniform float uDpr;
  varying vec2 vUv;
  varying float vDepth;

  const vec3 PAPER = vec3(0.937, 0.914, 0.875);
  const vec3 INK = vec3(0.04);
  const vec3 BLOOD = vec3(0.83, 0.165, 0.125);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  vec2 fitUv(vec2 uv) {
    vec2 c = uv - 0.5;
    if (uFit > 0.5) {
      if (uImg > uPlane) c.x *= uPlane / uImg; else c.y *= uImg / uPlane;
    } else {
      c *= 1.1;
      if (uImg > uPlane) c.y *= uImg / uPlane; else c.x *= uPlane / uImg;
    }
    return c + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    vec2 dir = uv - 0.5;
    float d = length(dir);
    uv += normalize(dir + 1e-4) * sin(d * 34.0 - uTime * 4.0) * 0.0045 * uHover;

    vec2 tuv = fitUv(uv);
    vec3 col = PAPER;
    if (tuv.x >= 0.0 && tuv.x <= 1.0 && tuv.y >= 0.0 && tuv.y <= 1.0) col = texture2D(uTex, tuv).rgb;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));

    // screentone for pages far from the reader, mono when in focus, colour on hover
    vec2 g = gl_FragCoord.xy / (5.0 * uDpr);
    float dotDist = length(fract(g) - 0.5);
    float tone = smoothstep(dotDist - 0.07, dotDist + 0.07, (1.0 - lum) * 0.72);
    vec3 halftone = mix(PAPER, INK, tone);
    vec3 mono = vec3(lum) * vec3(1.0, 0.98, 0.95);
    vec3 outc = mix(mix(halftone, mono, smoothstep(0.3, 0.9, uFocus)), col, uHover);

    // ink bleed: the page is inked in from the edges as it arrives (uInk 1 -> 0)
    float n = noise(vUv * 7.0) * 0.55 + noise(vUv * 23.0) * 0.25;
    float edgeD = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float bleed = 1.0 - smoothstep(uInk - 0.06, uInk + 0.06, edgeD * 2.2 + n * 0.5);
    outc = mix(outc, INK, bleed * step(0.001, uInk));

    // manga panel border: ink, red on hover
    float edge = min(min(vUv.x, 1.0 - vUv.x) * uPlane, min(vUv.y, 1.0 - vUv.y));
    float border = 1.0 - smoothstep(0.012, 0.02, edge);
    outc = mix(outc, mix(INK, BLOOD, uHover), border);

    if (!gl_FrontFacing) outc = INK + halftone * 0.05;

    outc = mix(outc, vec3(0.039), smoothstep(9.0, 24.0, vDepth) * 0.9);
    gl_FragColor = vec4(outc, uAlpha);
  }
`;

function bentPlane() {
  const geo = new THREE.PlaneGeometry(W, H, 24, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / BEND;
    pos.setX(i, Math.sin(a) * BEND);
    pos.setZ(i, Math.cos(a) * BEND - BEND);
  }
  geo.computeVertexNormals();
  return geo;
}

// deterministic per-card layout: angle on the helix, radius, tilt, scale
function layout(n) {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, (_, i) => {
    const a = i * STEP + 0.4;
    const rad = RADIUS * (0.85 + r() * 0.35);
    return {
      x: Math.cos(a) * rad,
      y: Math.sin(a) * rad * 0.62,
      z: -i * DZ,
      tilt: (r() - 0.5) * 0.36,
      yaw: -Math.cos(a) * 0.55,
      scale: 0.88 + r() * 0.3,
    };
  });
}

const tmp = new THREE.Vector3();

function Card({ index, slot, texture, geometry, fit, cam, hovered, onHover, onSelect, dpr }) {
  const mesh = useRef(null);
  const uniforms = useMemo(() => {
    const img = texture.image;
    return {
      uTex: { value: texture },
      uImg: { value: img ? img.width / img.height : 1 },
      uPlane: { value: W / H },
      uFit: { value: fit === "cover" ? 1 : 0 },
      uHover: { value: 0 },
      uFocus: { value: 0 },
      uAlpha: { value: 1 },
      uInk: { value: 0.6 },
      uTime: { value: 0 },
      uDpr: { value: dpr },
    };
  }, [texture, fit, dpr]);

  useFrame((state, delta) => {
    const m = mesh.current;
    // R3F copies the uniforms prop onto the material: always write to the material's own set
    const u = m.material.uniforms;
    u.uHover.value = THREE.MathUtils.damp(u.uHover.value, hovered.current === index ? 1 : 0, 7, delta);
    u.uTime.value = state.clock.elapsedTime;

    // signed distance from the focus point: <0 still ahead, >0 passing the camera
    const rel = slot.z - (cam.current.z - FOCUS);
    const pull = Math.exp(-(rel * rel) / (rel < 0 ? 8 : 5)); // wide approach, quick exit
    const peel = Math.max(0, rel) / FOCUS; // 0..1+ as it passes the lens
    const side = Math.sign(slot.x) || 1;

    m.position.set(
      THREE.MathUtils.lerp(slot.x, 0, pull * 0.92) + side * peel * peel * 3.2,
      THREE.MathUtils.lerp(slot.y, -0.05, pull * 0.92),
      slot.z + u.uHover.value * 0.6
    );
    m.rotation.set(0, THREE.MathUtils.lerp(slot.yaw, 0, pull) + side * peel * 0.9, THREE.MathUtils.lerp(slot.tilt, 0, pull * 0.8));
    m.scale.setScalar(slot.scale * (1 + pull * 0.08) * (1 + u.uHover.value * 0.12));

    u.uFocus.value = THREE.MathUtils.damp(u.uFocus.value, pull, 6, delta);
    // ink drains off the page as it approaches, floods back once it has passed
    const inkTarget = rel < -DZ * 2.5 ? 0.6 : rel > FOCUS * 0.5 ? 0.9 : 0;
    u.uInk.value = THREE.MathUtils.damp(u.uInk.value, inkTarget, 3, delta);
    u.uAlpha.value = 1 - THREE.MathUtils.smoothstep(peel, 0.55, 0.95);
    m.visible = u.uAlpha.value > 0.01;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(index);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
    >
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} side={THREE.DoubleSide} transparent />
    </mesh>
  );
}

/** Red ink thread winding through the helix, and drifting ink motes. */
function Thread({ count }) {
  const tube = useMemo(() => {
    const pts = [];
    for (let i = -8; i <= (count + 1) * 8; i++) {
      const t = i / 8;
      const a = t * STEP + 0.4;
      pts.push(new THREE.Vector3(Math.cos(a) * RADIUS * 1.45, Math.sin(a) * RADIUS * 0.9, -t * DZ));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.014, 5, false);
  }, [count]);
  const motes = useMemo(() => {
    const n = 420;
    const arr = new Float32Array(n * 3);
    let s = 3;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = 2 + r() * 6;
      arr.set([Math.cos(a) * d, Math.sin(a) * d * 0.7, 6 - r() * (count * DZ + 12)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  return (
    <>
      <mesh geometry={tube}>
        <meshBasicMaterial color="#d42a20" />
      </mesh>
      <points geometry={motes}>
        <pointsMaterial color="#efe9df" size={0.035} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
      </points>
    </>
  );
}

function Tunnel({ items, progress, hoveredIndex, onHover, onSelect, sway }) {
  const hovered = useRef(null);
  hovered.current = hoveredIndex;
  const cam = useRef(new THREE.Vector3(0, 0, FOCUS + 1));
  const geometry = useMemo(bentPlane, []);
  const slots = useMemo(() => layout(items.length), [items.length]);
  const { camera, pointer, gl, size } = useThree();
  const dpr = gl.getPixelRatio();
  const urls = useMemo(() => items.map((it) => it.texture), [items]);
  const textures = useLoader(THREE.TextureLoader, urls);
  textures.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
  });
  const n = items.length;

  const look = useRef({ x: 0, y: 0 });
  useFrame((state, delta) => {
    // steering input: the pointer, plus a slow drift on touch screens where there is no hover
    const t = state.clock.elapsedTime;
    const px = pointer.x * (sway ? 0.6 : 1) + (sway ? Math.sin(t * 0.45) * 0.4 : 0);
    const py = pointer.y * (sway ? 0.6 : 1) + (sway ? Math.sin(t * 0.33 + 1) * 0.3 : 0);
    look.current.x = THREE.MathUtils.damp(look.current.x, px, 3, delta);
    look.current.y = THREE.MathUtils.damp(look.current.y, py, 3, delta);
    const p = look.current;
    // page hold: each artwork rests in focus for part of its scroll distance, then the camera travels
    const raw = progress.current * (n - 1);
    const base = Math.floor(raw);
    const page = Math.min(n - 1, base + THREE.MathUtils.smoothstep(raw - base, 0.3, 0.7));
    const c = cam.current;
    c.z = THREE.MathUtils.damp(c.z, -page * DZ + FOCUS, 3.2, delta);
    // the camera banks along the helix a little, plus the pointer
    const a = ((FOCUS - c.z) / DZ) * STEP + 0.4;
    c.x = THREE.MathUtils.damp(c.x, Math.cos(a) * 0.35 + p.x * 0.9, 2.5, delta);
    c.y = THREE.MathUtils.damp(c.y, Math.sin(a) * 0.25 + p.y * 0.6, 2.5, delta);
    // portrait screens (phones): widen the lens a little and step back so the page in focus
    // fits the narrow view with the tunnel still visible around it, as it does on desktop
    const aspect = size.width / size.height;
    const fov = aspect < 1 ? 60 : 52;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const back = Math.max(0, 2.6 / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect) - 3.8);
    camera.position.set(c.x, c.y, c.z + back);
    tmp.set(c.x * 0.3 - p.x * 0.35, c.y * 0.3 - p.y * 0.25, c.z - FOCUS - 2);
    camera.lookAt(tmp);
    camera.rotateZ(-p.x * 0.04);
  });

  return (
    <>
      {items.map((it, i) => (
        <Card
          key={it.id}
          index={i}
          slot={slots[i]}
          texture={textures[i]}
          geometry={geometry}
          fit={it.img.fit}
          cam={cam}
          hovered={hovered}
          onHover={onHover}
          onSelect={onSelect}
          dpr={dpr}
        />
      ))}
      <Thread count={n} />
    </>
  );
}

export default function SpiralScene({ items, progress, hoveredIndex, onHover, onSelect, active, sway = false }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      // measure layout size, not the transformed box: the stage zooms in with a CSS scale on entry,
      // and re-measuring on scroll would reallocate the WebGL buffers every frame of that zoom
      resize={{ scroll: false, offsetSize: true }}
      camera={{ position: [0, 0, FOCUS + 1], fov: 52, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onPointerMissed={() => onHover(null)}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Tunnel items={items} progress={progress} hoveredIndex={hoveredIndex} onHover={onHover} onSelect={onSelect} sway={sway} />
      </Suspense>
    </Canvas>
  );
}
