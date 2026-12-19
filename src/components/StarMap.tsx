"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, Lock, Maximize2, Minus, Plus, ScanSearch, Sparkles, X } from "lucide-react";
import { KIND_LABEL, TONE_COLOR, type CaseDoc, type CaseLink, type DocKind } from "@/lib/case";
import { useI18n } from "@/lib/i18n";
import { OriginalViewer } from "./OriginalViewer";

/* ------------------------------------------------------------------ data helpers */

export const STAR_COLOR: Record<DocKind, string> = {
  chat: "#9fd3ff",
  contract: "#ffd98a",
  payslip: "#8ff0d2",
  bank: "#ffb38a",
  letter: "#f4a6c8",
  other: "#cfc6ff",
};

type P = { x: number; y: number };
type Star = CaseDoc & P & { r: number; deg: number };

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The most connected document becomes the bright centre star. The others orbit it at different distances, like a constellation. */
export function layoutSky(docs: CaseDoc[], links: CaseLink[]): Star[] {
  const deg = (id: string) => links.filter((l) => l.from === id || l.to === id).length;
  const hub = [...docs].sort((a, b) => deg(b.id) - deg(a.id))[0];
  const rest = docs.filter((d) => d !== hub);
  const out: Star[] = [];
  docs.forEach((d) => {
    const dg = deg(d.id);
    const r = 15 + Math.min(dg, 4) * 4;
    if (d === hub) { out.push({ ...d, x: 0, y: 0, r: r + 4, deg: dg }); return; }
    const i = rest.indexOf(d);
    const a = -Math.PI / 2 + 0.45 + (i * 2 * Math.PI) / Math.max(rest.length, 1) + (hash(i + 3) - 0.5) * 0.5;
    const dist = 440 + hash(i + 11) * 200;
    out.push({ ...d, x: Math.round(Math.cos(a) * dist * 1.25), y: Math.round(Math.sin(a) * dist * 0.9), r, deg: dg });
  });
  return out;
}

function bounds(stars: P[], pad = 400) {
  const xs = stars.map((s) => s.x), ys = stars.map((s) => s.y);
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
}

function curve(a: P, b: P, flip: number) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const c = { x: (a.x + b.x) / 2 + (-dy / len) * len * 0.1 * flip, y: (a.y + b.y) / 2 + (dx / len) * len * 0.1 * flip };
  const at = (t: number): P => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  return { d: `M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`, at };
}

/** Background dust. Created once, three depths. */
const DUST = (() => {
  const mk = (seed: number, n: number, range: number, rmin: number, rmax: number) => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ x: (r() - 0.5) * 2 * range, y: (r() - 0.5) * 2 * range, r: rmin + r() * (rmax - rmin), o: 0.25 + r() * 0.6, t: r() < 0.14 ? r() * 4 : -1 }));
  };
  return { far: mk(7, 170, 2200, 0.7, 1.4), mid: mk(21, 110, 2600, 1, 2), near: mk(5, 70, 2600, 1.4, 2.6) };
})();
const NEBULAE = [
  { x: -500, y: -300, rx: 820, ry: 520, c: "#4f46e5", o: 0.22 },
  { x: 650, y: 200, rx: 760, ry: 520, c: "#7c3aed", o: 0.17 },
  { x: -150, y: 520, rx: 640, ry: 400, c: "#0f766e", o: 0.16 },
  { x: 380, y: -480, rx: 560, ry: 340, c: "#be185d", o: 0.1 },
];
const FIGURE: P[] = [{ x: -1100, y: -700 }, { x: -820, y: -560 }, { x: -640, y: -760 }, { x: -380, y: -640 }, { x: -520, y: -420 }, { x: -820, y: -300 }];
const FIGURE_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [4, 5]];

/* ------------------------------------------------------------------ shared svg bits */

function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      {(Object.keys(STAR_COLOR) as DocKind[]).map((k) => (
        <radialGradient key={k} id={`${uid}-g-${k}`}>
          <stop offset="0" stopColor={STAR_COLOR[k]} stopOpacity="0.55" />
          <stop offset="0.35" stopColor={STAR_COLOR[k]} stopOpacity="0.16" />
          <stop offset="1" stopColor={STAR_COLOR[k]} stopOpacity="0" />
        </radialGradient>
      ))}
      {NEBULAE.map((n, i) => (
        <radialGradient key={i} id={`${uid}-n${i}`}>
          <stop offset="0" stopColor={n.c} stopOpacity={n.o} />
          <stop offset="1" stopColor={n.c} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  );
}

function Dust({ layer, glow }: { layer: "far" | "mid" | "near"; glow?: boolean }) {
  return (
    <>
      {DUST[layer].map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={layer === "far" ? "#c7d2fe" : "#fff"} opacity={s.o} style={s.t >= 0 && glow ? { animation: `twinkle ${3 + s.t}s ${s.t}s infinite` } : undefined} />
      ))}
    </>
  );
}

function Nebulae({ uid }: { uid: string }) {
  return <>{NEBULAE.map((n, i) => <ellipse key={i} cx={n.x} cy={n.y} rx={n.rx} ry={n.ry} fill={`url(#${uid}-n${i})`} />)}</>;
}

function StarGlyph({ s, uid, dim, active, pulse, dyn }: { s: Star; uid: string; dim?: boolean; active?: boolean; pulse?: number; dyn?: boolean }) {
  const R = s.r * 2.5, w = s.r * 0.26;
  const spike = `M0 ${-R} Q${w} ${-w} ${R} 0 Q${w} ${w} 0 ${R} Q${-w} ${w} ${-R} 0 Q${-w} ${-w} 0 ${-R}Z`;
  const c = STAR_COLOR[s.kind];
  return (
    <g {...(dyn ? { "data-gs": "", "data-x": s.x, "data-y": s.y } : {})} transform={`translate(${s.x} ${s.y})`} opacity={dim ? 0.38 : 1} style={{ transition: "opacity .3s" }}>
      <circle r={s.r * 6.5} fill={`url(#${uid}-g-${s.kind})`} style={{ animation: `twinkle ${3.4 + (pulse ?? 0) * 0.3}s ${(pulse ?? 0) * 0.5}s infinite` }} />
      <path d={spike} fill={c} opacity={0.9} />
      <path d={spike} fill={c} opacity={0.55} transform="rotate(45) scale(0.55)" />
      <circle r={s.r * 0.9} fill={c} opacity={0.35} />
      <circle r={s.r * 0.45} fill="#fff" />
      {active && (
        <>
          <circle r={s.r * 1.9} fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.9} />
          <circle r={s.r * 1.9} fill="none" stroke={c} strokeWidth={1.5} style={{ animation: "ring-out 1.8s ease-out infinite", transformOrigin: "center", transformBox: "fill-box" }} />
        </>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ inline preview */

/** A compact preview card in the page. Tapping it opens the full star map. */
export function StarMap({ docs, links, title }: { docs: CaseDoc[]; links: CaseLink[]; title?: string }) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, "");
  const stars = useMemo(() => layoutSky(docs, links), [docs, links]);
  const byId = useMemo(() => new Map(stars.map((s) => [s.id, s])), [stars]);
  const [open, setOpen] = useState<string | null | false>(false);
  if (!stars.length) return null;
  const b = bounds(stars, 240);
  const vw = b.x1 - b.x0, vh = b.y1 - b.y0;
  return (
    <>
      <div className="group relative overflow-hidden rounded-3xl ring-1 ring-black/10" style={{ background: "radial-gradient(120% 100% at 30% 10%, #1a2352 0%, #0a0f24 55%, #04060e 100%)" }}>
        <button onClick={() => setOpen(null)} aria-label={t("Open the star map")} className="block aspect-[4/3.4] w-full sm:aspect-[16/9]">
          <svg viewBox={`${b.x0} ${b.y0} ${vw} ${vh}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
            <Defs uid={uid} />
            <Nebulae uid={uid} />
            <Dust layer="far" /><Dust layer="mid" /><Dust layer="near" glow />
            {links.map((l, i) => {
              const a = byId.get(l.from), c = byId.get(l.to);
              return a && c ? <path key={l.id} d={curve(a, c, i % 2 ? 1 : -1).d} fill="none" stroke={TONE_COLOR[l.tone]} strokeWidth={3.2} opacity={0.8} strokeDasharray={l.tone === "conflict" ? "14 9" : undefined} /> : null;
            })}
            {stars.map((s, i) => (
              <g key={s.id} onClick={(e) => { e.stopPropagation(); setOpen(s.id); }} style={{ cursor: "pointer" }}>
                <StarGlyph s={s} uid={uid} pulse={i} />
                <text x={s.x} y={s.y + s.r * 3.4 + 34} textAnchor="middle" fontSize={34} fill="#e6ebff" opacity={0.9}>{t(s.name).length > 20 ? t(s.name).slice(0, 19) + "…" : t(s.name)}</text>
              </g>
            ))}
          </svg>
        </button>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3.5 text-white">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ffd98a]">{title ? t(title) : t("Case sky")}</p>
            <p className="mt-0.5 text-xs text-white/70">{t("{n} stars · {m} connections", { n: stars.length, m: links.length })}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur transition group-hover:bg-white/20"><Maximize2 size={13} />{t("Explore the sky")}</span>
        </div>
      </div>
      {open !== false && <StarMapViewer docs={docs} links={links} title={title} initialId={open} onClose={() => setOpen(false)} />}
    </>
  );
}

/* ------------------------------------------------------------------ full explorer */

type Sel = { type: "doc" | "link"; id: string } | null;
const K_MIN = 0.22, K_MAX = 5;

type VProps = { docs: CaseDoc[]; links: CaseLink[]; title?: string; initialId: string | null; onClose: () => void };
function StarMapViewer(p: VProps) {
  return createPortal(<Viewer {...p} />, document.body);
}

function Viewer({ docs, links, title, initialId, onClose }: VProps) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, "");
  const stars = useMemo(() => layoutSky(docs, links), [docs, links]);
  const byId = useMemo(() => new Map(stars.map((s) => [s.id, s])), [stars]);
  const bnd = useMemo(() => bounds(stars), [stars]);
  const [sel, setSel] = useState<Sel>(initialId ? { type: "doc", id: initialId } : null);
  const [level, setLevel] = useState(0);
  const [viewer, setViewer] = useState<CaseDoc | null>(null);
  const [hint, setHint] = useState(true);

  const root = useRef<HTMLDivElement>(null);
  const worldG = useRef<SVGGElement>(null);
  const farG = useRef<SVGGElement>(null);
  const midG = useRef<SVGGElement>(null);
  const hudBox = useRef<HTMLDivElement>(null);
  const miniRect = useRef<SVGRectElement>(null);
  const cam = useRef({ x: 0, y: 0, k: 1 });
  const size = useRef({ w: 1, h: 1 });
  const anim = useRef(0);
  const levelRef = useRef(0);
  const ptrs = useRef(new Map<number, P>());
  const drag = useRef({ moved: false, sx: 0, sy: 0, d0: 0 });
  const reduce = useRef(false);

  const clampCam = useCallback(() => {
    const c = cam.current, { w, h } = size.current;
    c.k = Math.min(K_MAX, Math.max(K_MIN, c.k));
    const wx = (w / 2 - c.x) / c.k, wy = (h / 2 - c.y) / c.k;
    const nx = Math.min(bnd.x1 + 200, Math.max(bnd.x0 - 200, wx)), ny = Math.min(bnd.y1 + 200, Math.max(bnd.y0 - 200, wy));
    c.x = w / 2 - nx * c.k; c.y = h / 2 - ny * c.k;
  }, [bnd]);

  const apply = useCallback(() => {
    clampCam();
    const { x, y, k } = cam.current;
    worldG.current?.setAttribute("transform", `translate(${x} ${y}) scale(${k})`);
    farG.current?.setAttribute("transform", `translate(${x * 0.22} ${y * 0.22}) scale(${1 + (k - 1) * 0.22})`);
    midG.current?.setAttribute("transform", `translate(${x * 0.55} ${y * 0.55}) scale(${1 + (k - 1) * 0.55})`);
    const g = Math.pow(k, -0.55), rg = Math.pow(k, 0.45);
    worldG.current?.querySelectorAll<SVGGElement>("[data-gs]").forEach((el) => el.setAttribute("transform", `translate(${el.dataset.x} ${el.dataset.y}) scale(${g})`));
    hudBox.current?.querySelectorAll<HTMLElement>("[data-hx]").forEach((el) => {
      const wx = +el.dataset.hx!, wy = +el.dataset.hy!, r = +(el.dataset.hr ?? 0);
      const side = el.dataset.side;
      const sx = wx * k + x, sy = wy * k + y;
      el.style.transform = side === "right" ? `translate(${sx + r * rg * 1.1 + 18}px, ${sy}px) translateY(-50%)` : side === "below" ? `translate(${sx}px, ${sy + r * rg * 1.25 + 14}px) translateX(-50%)` : `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
    });
    const { w, h } = size.current;
    const mm = miniRect.current;
    if (mm) {
      mm.setAttribute("x", String((-x / k))); mm.setAttribute("y", String((-y / k)));
      mm.setAttribute("width", String(w / k)); mm.setAttribute("height", String(h / k));
    }
    const lv = k < 0.9 ? 0 : k < 1.7 || w < 768 ? 1 : 2;
    if (lv !== levelRef.current) { levelRef.current = lv; setLevel(lv); }
  }, [clampCam]);

  const flyTo = useCallback((cx: number, cy: number, k: number, ax: number, ay: number, ms = 900) => {
    cancelAnimationFrame(anim.current);
    const c0 = cam.current;
    const from = { wx: (ax - c0.x) / c0.k, wy: (ay - c0.y) / c0.k, k: c0.k };
    k = Math.min(K_MAX, Math.max(K_MIN, k));
    const set = (wx: number, wy: number, kk: number) => { cam.current = { k: kk, x: ax - wx * kk, y: ay - wy * kk }; apply(); };
    if (reduce.current || ms === 0) { set(cx, cy, k); return; }
    const t0 = performance.now();
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms), e = ease(t);
      set(from.wx + (cx - from.wx) * e, from.wy + (cy - from.wy) * e, from.k * (k / from.k) ** e);
      if (t < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [apply]);

  const anchor = useCallback(() => {
    const { w, h } = size.current;
    const md = w >= 768;
    return md ? { ax: (w - 380) / 2, ay: h / 2 } : { ax: w / 2, ay: (h * 0.5) / 2 + 36 };
  }, []);

  const fit = useCallback((ms = 900) => {
    const { w, h } = size.current;
    const bw = bnd.x1 - bnd.x0, bh = bnd.y1 - bnd.y0;
    flyTo((bnd.x0 + bnd.x1) / 2, (bnd.y0 + bnd.y1) / 2, Math.min(w / bw, (h - 120) / bh), w / 2, h / 2, ms);
  }, [bnd, flyTo]);

  const focusStar = useCallback((id: string, ms = 900) => {
    const s = byId.get(id);
    if (!s) return;
    const { ax, ay } = anchor();
    flyTo(s.x, s.y, Math.max(cam.current.k, 2.1), ax, ay, ms);
  }, [byId, anchor, flyTo]);

  const zoomAt = useCallback((sx: number, sy: number, f: number) => {
    const c = cam.current;
    const nk = Math.min(K_MAX, Math.max(K_MIN, c.k * f)), r = nk / c.k;
    cam.current = { k: nk, x: sx - (sx - c.x) * r, y: sy - (sy - c.y) * r };
    apply();
  }, [apply]);

  const zoomBtn = (f: number) => {
    const { w, h } = size.current;
    const c = cam.current;
    const wx = (w / 2 - c.x) / c.k, wy = (h / 2 - c.y) / c.k;
    flyTo(wx, wy, c.k * f, w / 2, h / 2, 280);
  };

  // set up size, opening animation
  useLayoutEffect(() => {
    const el = root.current!;
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => { size.current = { w: el.clientWidth, h: el.clientHeight }; };
    measure();
    const { w, h } = size.current;
    const bw = bnd.x1 - bnd.x0, bh = bnd.y1 - bnd.y0;
    const k0 = Math.min(w / bw, (h - 120) / bh);
    cam.current = { k: k0 * 0.3, x: w / 2 - ((bnd.x0 + bnd.x1) / 2) * k0 * 0.3, y: h / 2 - ((bnd.y0 + bnd.y1) / 2) * k0 * 0.3 };
    apply();
    const raf = requestAnimationFrame(() => (initialId ? focusStar(initialId, 1300) : fit(1300)));
    const ro = new ResizeObserver(() => { measure(); apply(); });
    ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(anim.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 6500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => { apply(); }, [level, sel, apply]);

  // wheel + keyboard + scroll lock
  useEffect(() => {
    const el = root.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(anim.current);
      setHint(false);
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (sel) setSel(null); else onClose(); }
      else if (e.key === "+" || e.key === "=") zoomBtn(1.5);
      else if (e.key === "-") zoomBtn(1 / 1.5);
      else if (e.key === "0") fit(500);
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const d = 60, c = cam.current;
        cam.current = { ...c, x: c.x + (e.key === "ArrowLeft" ? d : e.key === "ArrowRight" ? -d : 0), y: c.y + (e.key === "ArrowUp" ? d : e.key === "ArrowDown" ? -d : 0) };
        apply();
      }
    };
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { el.removeEventListener("wheel", wheel); window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, apply, zoomAt, onClose]);

  /* pointer: drag to pan, pinch to zoom */
  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(anim.current);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { moved: false, sx: e.clientX, sy: e.clientY, d0: 0 };
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; drag.current.d0 = Math.hypot(a.x - b.x, a.y - b.y); drag.current.moved = true; }
  };
  const move = (e: React.PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId);
    if (!prev) return;
    const r = root.current!.getBoundingClientRect();
    const now = { x: e.clientX, y: e.clientY };
    if (ptrs.current.size === 1) {
      if (!drag.current.moved && Math.hypot(now.x - drag.current.sx, now.y - drag.current.sy) > 6) {
        drag.current.moved = true; setHint(false);
        try { root.current!.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      if (drag.current.moved) { cam.current = { ...cam.current, x: cam.current.x + now.x - prev.x, y: cam.current.y + now.y - prev.y }; apply(); }
      ptrs.current.set(e.pointerId, now);
    } else if (ptrs.current.size === 2) {
      const before = [...ptrs.current.values()];
      ptrs.current.set(e.pointerId, now);
      const after = [...ptrs.current.values()];
      const d1 = Math.hypot(after[0].x - after[1].x, after[0].y - after[1].y), d0 = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y) || d1;
      const mx = (after[0].x + after[1].x) / 2 - r.left, my = (after[0].y + after[1].y) / 2 - r.top;
      const pmx = (before[0].x + before[1].x) / 2 - r.left, pmy = (before[0].y + before[1].y) / 2 - r.top;
      cam.current = { ...cam.current, x: cam.current.x + mx - pmx, y: cam.current.y + my - pmy };
      zoomAt(mx, my, d1 / d0);
    }
  };
  const up = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); };

  const pick = (s: Sel) => {
    setSel(s);
    if (s?.type === "doc") focusStar(s.id);
    if (s?.type === "link") {
      const l = links.find((x) => x.id === s.id)!, a = byId.get(l.from)!, b = byId.get(l.to)!;
      const { ax, ay } = anchor(), { w, h } = size.current;
      const dx = Math.abs(a.x - b.x) + 360, dy = Math.abs(a.y - b.y) + 360;
      flyTo((a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(2.2, (w >= 768 ? w - 380 : w) / dx, (h * 0.5) / dy * (w >= 768 ? 2 : 1)), ax, ay, 900);
    }
  };
  const clickBg = (e: React.MouseEvent) => {
    if (drag.current.moved) return;
    if ((e.target as Element).closest("[data-star],[data-pill],[data-card]")) return;
    if (sel) { setSel(null); fit(700); }
  };

  const connected = useMemo(() => {
    const s = new Set<string>();
    if (sel?.type === "doc") links.forEach((l) => { if (l.from === sel.id) s.add(l.to); if (l.to === sel.id) s.add(l.from); });
    if (sel?.type === "link") { const l = links.find((x) => x.id === sel.id); if (l) { s.add(l.from); s.add(l.to); } }
    return s;
  }, [sel, links]);
  const dimmed = (id: string) => !!sel && !(sel.type === "doc" && sel.id === id) && !connected.has(id);

  const mini = bnd;
  const doc = sel?.type === "doc" ? byId.get(sel.id) : null;
  const link = sel?.type === "link" ? links.find((l) => l.id === sel.id) : null;
  const flip = (i: number) => (i % 2 ? 1 : -1);

  const ui = (
    <div className="fixed inset-0 z-[70] select-none overflow-hidden bg-[#04060e] text-white" style={{ animation: "map-open .5s cubic-bezier(.2,.8,.2,1)" }} role="dialog" aria-modal="true" aria-label={t("Case star map")}>
      <div ref={root} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={clickBg}
        style={{ background: "radial-gradient(110% 90% at 50% 35%, #141c46 0%, #0a0f26 50%, #04060e 100%)" }}>
        <svg className="absolute inset-0 h-full w-full" aria-label={t("Documents as stars; drag to move, scroll or pinch to zoom")}>
          <Defs uid={uid} />
          <g ref={farG}><Nebulae uid={uid} /><Dust layer="far" /></g>
          <g ref={midG}>
            <Dust layer="mid" glow />
            {FIGURE_LINES.map(([a, b]) => <line key={a + "-" + b} x1={FIGURE[a].x} y1={FIGURE[a].y} x2={FIGURE[b].x} y2={FIGURE[b].y} stroke="#c7d2fe" strokeOpacity={0.14} strokeWidth={1.2} />)}
            {FIGURE.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3.2} fill="#e0e7ff" opacity={0.6} />)}
          </g>
          <g ref={worldG}>
            {/* star chart rings and ticks */}
            <g stroke="#a5b4fc" fill="none" opacity={0.2}>
              {[300, 560, 860].map((r) => <ellipse key={r} rx={r * 1.25} ry={r * 0.9} strokeDasharray={r === 560 ? "2 10" : undefined} strokeWidth={1} />)}
              {Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return <line key={i} x1={Math.cos(a) * 1050} y1={Math.sin(a) * 760} x2={Math.cos(a) * 1090} y2={Math.sin(a) * 790} strokeWidth={i % 6 === 0 ? 2 : 1} />; })}
              <line x1={-1120} y1={0} x2={1120} y2={0} strokeWidth={0.6} opacity={0.5} /><line x1={0} y1={-800} x2={0} y2={800} strokeWidth={0.6} opacity={0.5} />
            </g>
            <Dust layer="near" glow />
            {links.map((l, i) => {
              const a = byId.get(l.from), b = byId.get(l.to);
              if (!a || !b) return null;
              const c = TONE_COLOR[l.tone], cv = curve(a, b, flip(i));
              const on = sel?.type === "link" ? sel.id === l.id : sel?.type === "doc" ? l.from === sel.id || l.to === sel.id : true;
              return (
                <g key={l.id} opacity={on ? 1 : 0.14} style={{ transition: "opacity .3s" }}>
                  <path d={cv.d} fill="none" stroke={c} strokeWidth={14} opacity={0.1} strokeLinecap="round" />
                  <path d={cv.d} fill="none" stroke={c} strokeWidth={2.2} opacity={0.9} strokeLinecap="round" strokeDasharray={l.tone === "conflict" ? "10 8" : undefined} />
                  <path d={cv.d} fill="none" stroke="#fff" strokeWidth={2.6} opacity={0.9} strokeLinecap="round" strokeDasharray="1 34" style={{ animation: "flow 2.6s linear infinite" }} />
                </g>
              );
            })}
            {stars.map((s, i) => (
              <g key={s.id} data-star onClick={() => { if (!drag.current.moved) pick({ type: "doc", id: s.id }); }} style={{ cursor: "pointer" }} role="button" aria-label={t("{kind}: {name}", { kind: t(KIND_LABEL[s.kind]), name: t(s.name) })} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && pick({ type: "doc", id: s.id })}>
                <circle cx={s.x} cy={s.y} r={s.r * 4} fill="transparent" />
                <StarGlyph dyn s={s} uid={uid} dim={dimmed(s.id)} active={sel?.type === "doc" && sel.id === s.id} pulse={i} />
              </g>
            ))}
          </g>
        </svg>

        {/* labels, cards and pills live in HTML so the text stays sharp at every zoom */}
        <div ref={hudBox} className="pointer-events-none absolute inset-0">
          {title && (
            <div data-hx={bnd.x0 + (bnd.x1 - bnd.x0) / 2} data-hy={bnd.y0 + 90} className="absolute left-0 top-0 whitespace-nowrap text-center will-change-transform">
              <p className="text-[10px] font-semibold uppercase tracking-[0.5em] text-[#ffd98a]/80">{t("Constellation")}</p>
              <p className="font-display text-2xl italic text-white/80">{t(title)}</p>
            </div>
          )}
          {stars.map((s) => {
            const c = STAR_COLOR[s.kind], on = sel?.type === "doc" && sel.id === s.id;
            return level >= 2 ? (
              <div key={s.id} data-hx={s.x} data-hy={s.y} data-hr={s.r * 1.8} data-side="right" data-card className={`pointer-events-auto absolute left-0 top-0 w-60 cursor-pointer rounded-2xl border bg-[#0d1330]/80 p-3.5 text-left shadow-xl backdrop-blur-md will-change-transform ${on ? "border-white/50" : "border-white/15"} ${dimmed(s.id) ? "opacity-40" : ""}`} onClick={() => { if (!drag.current.moved) pick({ type: "doc", id: s.id }); }}>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: c }}>{t(KIND_LABEL[s.kind])}{s.enc && <Lock size={10} />}</p>
                <p className="mt-0.5 text-sm font-semibold leading-snug">{t(s.name)}</p>
                <p className="text-[11px] text-white/50">{t(s.date)}</p>
                <ul className="mt-2 space-y-1 text-xs text-white/75">{s.facts.slice(0, 2).map((f) => <li key={f} className="line-clamp-2">· {t(f)}</li>)}</ul>
              </div>
            ) : (
              <div key={s.id} data-hx={s.x} data-hy={s.y} data-hr={s.r * 3} data-side="below" className={`pointer-events-none absolute left-0 top-0 w-40 text-center will-change-transform transition-opacity ${dimmed(s.id) ? "opacity-35" : ""}`}>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em]" style={{ color: c }}>{t(KIND_LABEL[s.kind])}</p>
                <p className="text-[13px] font-medium leading-tight text-white drop-shadow">{t(s.name)}</p>
              </div>
            );
          })}
          {links.map((l, i) => {
            const a = byId.get(l.from), b = byId.get(l.to);
            if (!a || !b) return null;
            const p = curve(a, b, flip(i)).at(l.t ?? 0.5), col = TONE_COLOR[l.tone];
            const on = sel?.type === "link" ? sel.id === l.id : sel?.type === "doc" ? l.from === sel.id || l.to === sel.id : true;
            return (
              <button key={l.id} data-pill data-hx={p.x} data-hy={p.y} onClick={() => { if (!drag.current.moved) pick({ type: "link", id: l.id }); }} className={`pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-full border bg-[#080d22]/85 px-2.5 py-1 text-[11px] font-semibold backdrop-blur will-change-transform transition-opacity ${on ? "" : "opacity-20"}`} style={{ color: col, borderColor: col + "aa" }}>
                {t(l.label)}
              </button>
            );
          })}
        </div>
      </div>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center gap-3 bg-gradient-to-b from-[#04060e]/90 to-transparent p-3 pb-8 sm:p-4">
        <button onClick={onClose} aria-label={t("Close star map")} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20"><X size={20} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-semibold leading-tight">{t("Your case sky")}</p>
          <p className="truncate text-xs text-white/55">{t("{n} stars · {m} connections", { n: stars.length, m: links.length })}</p>
        </div>
        <div className="pointer-events-auto hidden items-center gap-3 rounded-full bg-white/8 px-3.5 py-2 text-[11px] text-white/70 backdrop-blur sm:flex">
          {(Object.keys(STAR_COLOR) as DocKind[]).filter((k) => stars.some((s) => s.kind === k)).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: STAR_COLOR[k], boxShadow: `0 0 8px ${STAR_COLOR[k]}` }} />{t(KIND_LABEL[k])}</span>
          ))}
        </div>
      </div>

      {/* zoom controls */}
      <div className={`absolute z-10 flex flex-col gap-2 ${doc || link ? "right-3 top-24 md:right-[396px] md:top-auto md:bottom-6" : "right-3 bottom-8 md:right-5"}`}>
        {[
          { l: "Zoom in", i: <Plus size={19} />, k: "in" as const },
          { l: "Zoom out", i: <Minus size={19} />, k: "out" as const },
          { l: "Fit everything", i: <ScanSearch size={18} />, k: "fit" as const },
        ].map((b) => (
          <button key={b.l} onClick={() => (b.k === "fit" ? (setSel(null), fit(800)) : zoomBtn(b.k === "in" ? 1.6 : 1 / 1.6))} aria-label={t(b.l)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0d1330]/80 backdrop-blur hover:bg-white/15">{b.i}</button>
        ))}
      </div>

      {/* minimap */}
      {!(doc || link) && (
        <div className="pointer-events-none absolute bottom-8 left-3 z-10 hidden overflow-hidden rounded-xl border border-white/15 bg-[#0a1028]/80 backdrop-blur sm:block md:left-5">
          <svg width={150} height={104} viewBox={`${mini.x0 - 200} ${mini.y0 - 200} ${mini.x1 - mini.x0 + 400} ${mini.y1 - mini.y0 + 400}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
            {links.map((l) => { const a = byId.get(l.from), b = byId.get(l.to); return a && b ? <line key={l.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={TONE_COLOR[l.tone]} strokeWidth={6} opacity={0.6} /> : null; })}
            {stars.map((s) => <circle key={s.id} cx={s.x} cy={s.y} r={22} fill={STAR_COLOR[s.kind]} />)}
            <rect ref={miniRect} fill="#fff" fillOpacity={0.08} stroke="#fff" strokeOpacity={0.7} strokeWidth={8} />
          </svg>
        </div>
      )}

      {hint && !sel && (
        <p className="pointer-events-none absolute inset-x-0 top-20 z-10 mx-auto flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs text-white/80 backdrop-blur" style={{ animation: "rise .5s .6s both" }}>
          <Sparkles size={14} className="text-[#ffd98a]" /> {t("Drag to move · pinch or scroll to zoom · tap a star")}
        </p>
      )}

      {/* detail panel */}
      {(doc || link) && (
        <aside className="absolute inset-x-0 bottom-0 z-20 max-h-[52dvh] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-[#0b1128]/92 p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-2xl backdrop-blur-xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[380px] md:rounded-none md:border-l md:border-t-0 md:p-6" style={{ animation: "panel-in .35s cubic-bezier(.2,.8,.2,1)" }}>
          <button onClick={() => { setSel(null); fit(700); }} aria-label={t("Close details")} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"><X size={19} /></button>
          {doc && (
            <>
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: STAR_COLOR[doc.kind] }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAR_COLOR[doc.kind], boxShadow: `0 0 10px ${STAR_COLOR[doc.kind]}` }} />{t(KIND_LABEL[doc.kind])}
              </p>
              <h2 className="mt-2 pr-8 font-display text-2xl font-semibold leading-tight">{t(doc.name)}</h2>
              <p className="mt-1 flex items-center gap-2 text-xs text-white/55">{t(doc.date)}{doc.enc && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-white/80"><Lock size={10} />{t("Encrypted")}</span>}</p>
              <button onClick={() => setViewer(doc)} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-[#0b1128] transition hover:bg-[#fff3d1]"><Eye size={17} />{t("View original file")}</button>
              <p className="mt-4 text-sm leading-relaxed text-white/75">{t(doc.summary)}</p>
              <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">{t("Key facts found")}</h3>
              <ul className="mt-2 space-y-1.5 text-sm">{doc.facts.map((f) => <li key={f} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/50" />{t(f)}</li>)}</ul>
              <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">{t("Connected stars")}</h3>
              <ul className="mt-2 space-y-2">
                {links.filter((l) => l.from === doc.id || l.to === doc.id).map((l) => {
                  const o = byId.get(l.from === doc.id ? l.to : l.from)!;
                  return (
                    <li key={l.id}>
                      <button onClick={() => pick({ type: "doc", id: o.id })} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left hover:bg-white/10">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STAR_COLOR[o.kind] }} />
                        <span className="min-w-0 flex-1 text-sm"><span className="font-semibold" style={{ color: TONE_COLOR[l.tone] }}>{t(l.label)}</span> · {t(o.name)}</span>
                      </button>
                    </li>
                  );
                })}
                {!stars.length || links.every((l) => l.from !== doc.id && l.to !== doc.id) ? <li className="text-sm text-white/50">{t("Not connected to other documents yet.")}</li> : null}
              </ul>
              <p className="mt-5 text-[11px] text-white/40">{t("Demo analysis. The full system reads the file itself.")}</p>
            </>
          )}
          {link && (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: TONE_COLOR[link.tone] }}>{t(link.label)}</p>
              <h2 className="mt-2 pr-8 font-display text-2xl font-semibold leading-tight">{t("{a} and {b}", { a: t(byId.get(link.from)?.name ?? ""), b: t(byId.get(link.to)?.name ?? "") })}</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80">{t(link.detail)}</p>
              <div className="mt-5 grid gap-2">
                {[link.from, link.to].map((id) => (
                  <button key={id} onClick={() => pick({ type: "doc", id })} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-sm hover:bg-white/10">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAR_COLOR[byId.get(id)!.kind] }} />{t(byId.get(id)?.name ?? "")}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-[11px] text-white/40">{t("Demo analysis. General information, not legal advice.")}</p>
            </>
          )}
        </aside>
      )}
      {viewer && <OriginalViewer doc={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
  return ui;
}
