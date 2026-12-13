"use client";

/*
 * Closing scene, ported from floo.design: a field of work tiles on the inside of a slowly
 * turning sphere, with a "Let's build yours" call to action.
 * Based on the Marquee portfolio by Andrii Boichuk.
 * © 2026 Andrii Boichuk · https://aboichuk.com · Code: MIT License, keep this notice
 * (https://aboichuk.com/privacy/#license) · ref ab-fbf82ebd
 * Adapted for NEXBIZ Business Operating System.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { AuroraAtmosphere } from "@/components/ui/aurora-background";

export type ClosingTile = { src: string; title?: string; tag?: string };

export type ClosingTilesProps = {
  title?: string;
  subtitle?: string;
  badge?: string;
  headingTag?: "h1" | "h2";
  ctaLabel?: string;
  ctaSub?: string;
  href?: string;
  onCtaClick?: () => void;
  /** Optional compact secondary controls rendered below the primary WebGL pill */
  secondaryActions?: ReactNode;
  /** Avatar inside the button: an image URL or any node. */
  avatar?: ReactNode;
  tiles?: ClosingTile[];
  /** Turning speed; 1.3 is the original. */
  speed?: number;
  /** Speed multiplier while the pointer is on the button. */
  boost?: number;
  /** Rows of tiles across the view (more rows, smaller tiles). */
  rows?: number;
  /** Field of view in degrees. */
  fov?: number;
  /** How much of each cell a tile fills (0.4 to 0.9). */
  fill?: number;
  /** Scene background. */
  background?: string;
  /** Render live obsidian/grey Aurora motion behind the 3D sphere. */
  liveAurora?: boolean;
  /** Section height, any CSS length. */
  height?: string;
  className?: string;
};

// Curated local NEXBIZ platform & business visual tiles (reliable local SVG assets + fallback)
export const CLOSING_TILES: ClosingTile[] = [
  { src: "/tiles/tile-dashboard.svg", title: "Executive Command Dashboard", tag: "KPIs · Live Margins · Revenue Analytics" },
  { src: "/tiles/tile-khata.svg", title: "Smart Khata Digital Ledger", tag: "Income · Expenses · Receivables & Payables" },
  { src: "/tiles/tile-storefront.svg", title: "Shareable Digital Storefront", tag: "Catalog · Enquiries · Order Requests" },
  { src: "/tiles/tile-jarvis.svg", title: "Jarvis Particle AI Assistant", tag: "Voice Commands · Business Insights · Navigation" },
  { src: "/tiles/tile-inventory.svg", title: "Inventory & Stock Control", tag: "Valuation · Low-Stock Alerts · Restock Logs" },
  { src: "/tiles/tile-customers.svg", title: "Customer Insights & Loyalty", tag: "Retention Cohorts · Tiers · Purchase Frequency" },
  { src: "/tiles/tile-invoices.svg", title: "Smart Invoice Studio", tag: "GST Invoices · Receipts · PDF Export" },
  { src: "/tiles/tile-growth.svg", title: "What-If Business Simulator", tag: "Price · Discount · Ad Spend Projections" },
  { src: "/tiles/tile-festival.svg", title: "Festival Campaign Planner", tag: "Diwali · Holi · Eid · Wedding Playbooks" },
  { src: "/tiles/tile-trial.svg", title: "Product Trial Lab", tag: "Safe Pre-Launch Testing · Feedback Tracking" },
  { src: "/tiles/tile-analytics.svg", title: "Category & Margin Analytics", tag: "Category Mix · Profit Velocity · Reports" },
  { src: "/tiles/tile-bakery-cake.svg", title: "Sweet Crumbs Demo Catalog", tag: "Belgian Chocolate Truffle Cake · ₹1,650" },
  { src: "/tiles/tile-bakery-cookies.svg", title: "Artisan Product Showcases", tag: "Spiced Cardamom Butter Cookies · ₹540" },
  { src: "/tiles/tile-bakery-cupcake.svg", title: "Online Order Experiences", tag: "Rose & Pistachio Cupcake Box · ₹780" },
];

const FALLBACK_TILE_SRC = "/tiles/tile-dashboard.svg";

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (a: number, v: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp(0, (v - a) / (b - a), 1);
  return t * t * (3 - 2 * t);
};

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Layout = { F: number; w: number; h: number; W: number; H: number; safe: Rect; lat: number[]; lon: number[]; img: number[] };

function layout(W: number, H: number, safe: Rect, rows: number, fov: number, fill: number, nImg: number): Layout {
  const F = Math.max(W, H * 1.2, 560) / 2 / Math.tan(clamp(25, fov, 65) * RAD);
  const span = 2 * Math.atan(Math.sqrt(W * H) / 2 / F);
  const l = clamp(0.7, Math.sqrt(W * H) / 1138, 1);
  const d = (span / clamp(2, rows * l, 16)) * 1.06;
  const c = clamp(0.4, fill, 0.9);
  const u = (safe.y1 - safe.y0) / 2;
  const p = Math.max(8, H / 2 - u);
  const big = F * d * c > 0.75 * p;
  const m = big ? Math.max(d, Math.atan((u + p / 2) / F)) : d;
  const h = big ? Math.min(0.6 * p, F * m * c) : F * m * c;
  const w = (h * 4) / 3;
  const I = Math.min(
    Math.floor((72 * RAD) / m),
    Math.max(1, Math.ceil((Math.atan((H / 2 + Math.abs(safe.y0 + safe.y1) / 2) / F) + h / F / 2) / m - 1e-9) - 1),
  );
  const B = Math.cos(Math.min(I * m + h / F / 2, Math.PI / 2 - 0.01));
  const D = 2 * Math.max(1, Math.floor((Math.PI * B) / ((m * 4) / 3)));
  const j = TAU / D;
  const lat: number[] = [];
  const lon: number[] = [];
  const img: number[] = [];
  for (let V = -I; V <= I; V++)
    for (let L = V & 1; L < D; L += 2) {
      lat.push(V * m);
      lon.push(L * j);
      img.push((((L >> 1) + (V + I) * 5) % nImg + nImg) % nImg);
    }
  return { F, w, h, W, H, safe, lat, lon, img };
}

function wash(o: Layout, lat: number, lon: number) {
  const { F, w, h, W, H, safe } = o;
  const cl = Math.cos(lat);
  const sl = Math.sin(lat);
  const co = Math.cos(lon);
  const so = Math.sin(lon);
  const ctr = [F * cl * so, F * sl, F * cl * co];
  const ex = [co, 0, -so];
  const ey = [-sl * so, cl, -sl * co];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const z = ctr[2] + (a * w * ex[2] + b * h * ey[2]) / 2;
    if (z < 0.15 * F) return 1;
    xs.push((F * (ctr[0] + (a * w * ex[0] + b * h * ey[0]) / 2)) / z);
    ys.push((-F * (ctr[1] + (a * w * ex[1] + b * h * ey[1]) / 2)) / z);
  }
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  if (x0 > W / 2 || x1 < -W / 2 || y0 > H / 2 || y1 < -H / 2) return 1;
  const A = cl * co;
  const mx = (F * cl * so) / A;
  const my = (-F * sl) / A;
  const k = 1.08;
  const bx0 = mx + (x0 - mx) * k;
  const bx1 = mx + (x1 - mx) * k;
  const by0 = my + (y0 - my) * k;
  const by1 = my + (y1 - my) * k;
  const ft = Math.max(
    smooth(0, 1.5 * w, Math.max(safe.x0 - 2 - bx1, bx0 - safe.x1 - 2)),
    smooth(0, 0.15 * h, Math.max(safe.y0 - 2 - by1, by0 - safe.y1 - 2)),
  );
  const X = 0.34 * smooth(0.7, 1.3, Math.hypot(mx / (W / 2), my / (H / 2)));
  const facing = cl * co - (w * Math.abs(so) + h * Math.abs(sl * co)) / 2 / F;
  return 1 - (1 - X) * ft * smooth(0.15, 0.32, facing);
}

const NEXBIZ_MARK = (
  <svg viewBox="0 0 96 96" className="size-full" aria-hidden="true">
    <defs>
      <linearGradient id="nbMarkBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1c222d" />
        <stop offset="100%" stopColor="#090b10" />
      </linearGradient>
    </defs>
    <rect width="96" height="96" fill="url(#nbMarkBg)" />
    <path
      fill="#eef2f7"
      d="M27 68V28h7.5l24 29V28H66v40h-7.5l-24-29v29H27Z"
    />
  </svg>
);

// Button light: smoked silver & graphite palette with subtle WebGL lens response.
const FX = { colors: ["#eef2f7", "#d8e0eb", "#b6c2d2", "#ffffff"], speed: 1, boost: 3.6, scale: 0.4, intensity: 0.9, rim: 1, lens: 1.4, follow: 8, fill: 0.6 };
const FX_SHADER = `precision mediump float;
uniform vec2 R,Q,E;uniform vec3 A,B,C,D;uniform float T,H,K,M,P,S,I,Z,W,L,O,X;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return .5*n(p)+.25*n(p*2.)+.125*n(p*4.)+.0625*n(p*8.);}
void main(){
float a=R.x/R.y,t=T,r=O;
vec2 u=gl_FragCoord.xy/R,p=(2.*gl_FragCoord.xy-R)/R.y,d=abs(p)-vec2(a-r,1.-r);
float e=clamp(r-length(max(d,0.))-min(max(d.x,d.y),0.),0.,1.);
vec2 q=p*S;
for(float j=2.;j<5.;j++)q+=.6*sin(q.yx*j*2.5+t*vec2(1.,-.7)+j*vec2(1.7,2.9))/j;
float v0=.5+.5*sin(length(q)*2.4-t*.4);
vec2 w=u*vec2(2.,1.)*2.;
float n1=fb(w+t*.5),n2=fb(w+n1+vec2(t,t*1.2)*.5),b=smoothstep(.2,1.,u.x);
float e2=abs(e-X),fo=X>0.?smoothstep(0.,X,e):1.;
float rim=smoothstep((mix(.15,.35,n2)*mix(1.,1.4,H)+K*.15)*W,0.,e2)*mix(.6,1.5,b)*fo;
float sp=smoothstep(.03,0.,abs(e-X-.12+n1*.08))*mix(.5,2.,b)*W;
float l=smoothstep(L,0.,length(p-Q)),k=smoothstep(L*2.5,0.,length(p-Q));
vec3 c=mix(mix(A,B,smoothstep(.65,0.,u.y)),C,smoothstep(.15,.95,v0)*l*I*mix(.6,1.,H))-(A-C)*rim*(.15+.6*k)+D*sp*.2*k;
c+=C*K*exp(-length(u-.5)*6.)*.6;
gl_FragColor=vec4(c,1.);}`;

const CSS = `
.ct-btn{--h:min(clamp(74px,calc(2.6vw + 50px),102px),calc((100vw - 40px) / 4.4));--a:#eef2f7;--b:#d7dee8;height:var(--h);padding:0 calc(var(--h) * .48 - 8px) 0 8px;gap:14px;
background:linear-gradient(180deg,var(--a) 0%,var(--a) 35%,var(--b) 100%);box-shadow:inset 0 1px #ffffffe6,inset 0 -3px 8px -2px #14162822,0 16px 38px -12px #000b;
transition:background-color .28s cubic-bezier(.4,0,.2,1),box-shadow .28s cubic-bezier(.4,0,.2,1),transform .28s cubic-bezier(.4,0,.2,1),--a .28s cubic-bezier(.4,0,.2,1),--b .28s cubic-bezier(.4,0,.2,1);-webkit-tap-highlight-color:transparent;user-select:none}
.ct-btn:hover{--a:#f8fafc;--b:#e2e8f0}
.ct-btn:active{transform:scale(.97);transition-duration:.12s}
.ct-btn:focus-visible{outline:2px solid #cbd5e1;outline-offset:4px}
.ct-btn:after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;box-shadow:inset 0 1px #ffffffe6,inset 0 -3px 8px -2px #1416281a}
.ct-btn>:not(.ct-fx){position:relative;z-index:2}
.ct-fx{position:absolute;inset:0;z-index:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .4s cubic-bezier(.22,1,.36,1)}
.ct-btn.is-gl .ct-fx{opacity:1}
.ct-btn .ct-av{width:calc(var(--h) - 16px);height:calc(var(--h) - 16px);border:calc(var(--h) * .03) solid #cbd5e1;box-shadow:0 2px 6px #0f172a33}
.ct-btn .ct-lab{font:600 round(calc(var(--h) * .25),1px)/1.25 var(--nb-display-font,ui-sans-serif,system-ui,sans-serif);letter-spacing:-.025em;color:#0b0e14}
.ct-btn .ct-sub{font:400 min(14px,round(calc(var(--h) * .16),1px))/1.25 var(--nb-mono-font,ui-monospace,SFMono-Regular,Menlo,monospace);color:#475569}
@property --a{syntax:"<color>";inherits:true;initial-value:#eef2f7}
@property --b{syntax:"<color>";inherits:true;initial-value:#d7dee8}
.ct-tile{position:absolute;overflow:hidden;border-radius:10px;background:rgba(10,12,16,0.72);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.14);box-shadow:0 20px 44px -16px rgba(0,0,0,0.88),inset 0 1px 0 rgba(255,255,255,0.12);backface-visibility:hidden;will-change:transform,opacity}
.ct-tile img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none}
@keyframes ct-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
`;

export function ClosingTiles({
  title = "Your Business. Your Vision. One Intelligent Platform.",
  subtitle,
  badge = "Interactive Platform Universe · Drag or Click Any Tile",
  headingTag = "h2",
  ctaLabel = "Explore NEXBIZ",
  ctaSub = "Everything your business needs, in one place.",
  href = "/signup",
  onCtaClick,
  secondaryActions,
  avatar,
  tiles = CLOSING_TILES,
  speed = 1.15,
  boost = 2.2,
  rows = 9,
  fov = 47,
  fill = 0.86,
  background = "#040507",
  liveAurora = true,
  height = "min(86svh, 760px)",
  className = "",
}: ClosingTilesProps) {
  const rootRef = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const tileEls = useRef<(HTMLDivElement | null)[]>([]);
  const [lay, setLay] = useState<Layout | null>(null);
  const [focus, setFocus] = useState(-1);
  const live = useRef({ speed, boost, focus: -1, hot: false, inView: true });
  live.current.speed = speed;
  live.current.boost = boost;
  live.current.focus = focus;

  // Pause sphere rotation when offscreen
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        live.current.inView = entry.isIntersecting;
      },
      { threshold: 0.02 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // Lay out the grid from the section size and where the copy sits.
  useEffect(() => {
    const root = rootRef.current;
    const copy = copyRef.current;
    if (!root || !copy || !tiles.length) return;
    const run = () => {
      const r = root.getBoundingClientRect();
      const c = copy.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const mg = r.width < 768 ? 14 : 20;
      const safe = { x0: c.left - cx - mg, y0: c.top - cy - mg, x1: c.right - cx + mg, y1: c.bottom - cy + mg };
      setLay(layout(r.width, r.height, safe, rows, fov, fill, tiles.length));
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(root);
    ro.observe(copy);
    return () => ro.disconnect();
  }, [rows, fov, fill, tiles.length]);

  // Turn the sphere: autoplay spin, drag with inertia, boost while the button is hovered.
  useEffect(() => {
    const field = fieldRef.current;
    if (!lay || !field) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = 0;
    let drag = 0;
    let vel = 0;
    let push = 0;
    let rate = reduce ? 1 : live.current.boost;
    let last = performance.now();
    let raf = 0;
    let down: { x: number; id: number; moved: boolean } | null = null;

    const frame = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      if (live.current.inView) {
        const target = live.current.hot ? live.current.boost : 1;
        rate += (target - rate) * (1 - Math.exp(-dt / (target > rate ? 0.23 : 1.17)));
        if (!reduce && live.current.focus < 0) t += dt * live.current.speed * rate;
        if (!down) {
          vel = reduce ? 0 : (vel + push) * 0.972;
          push *= 0.965;
          drag += vel * dt * 60;
        }
        for (let i = 0; i < lay.lat.length; i++) {
          const el = tileEls.current[i];
          if (!el) continue;
          let lon = (lay.lon[i] + 4 * RAD * t + drag) % TAU;
          if (lon < 0) lon += TAU;
          if (lon > Math.PI) lon -= TAU;
          const lat = lay.lat[i];
          const wsh = Math.abs(lon) > 1.45 ? 1 : wash(lay, lat, lon);
          if (wsh >= 0.995) {
            if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
            continue;
          }
          el.style.visibility = "visible";
          el.style.opacity = (1 - wsh).toFixed(3);
          el.style.pointerEvents = wsh > 0.6 ? "none" : "auto";
          el.style.transform = `translateZ(${lay.F}px) rotateY(${-lon}rad) rotateX(${-lat}rad) translateZ(${-lay.F}px)`;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      down = { x: e.clientX, id: e.pointerId, moved: false };
      vel = push = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) < 4) return;
      if (!down.moved) {
        down.moved = true;
        field.setPointerCapture(e.pointerId);
        field.style.cursor = "grabbing";
      }
      down.x = e.clientX;
      drag += dx / lay.F;
      push += ((dx / lay.F) * 0.24 - push) * 0.36;
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const moved = down.moved;
      down = null;
      field.style.cursor = "";
      if (field.hasPointerCapture(e.pointerId)) field.releasePointerCapture(e.pointerId);
      if (!moved) {
        const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest("[data-tile]");
        if (hit && field.contains(hit)) setFocus(Number((hit as HTMLElement).dataset.tile));
      }
    };
    field.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(raf);
      field.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [lay]);

  useEffect(() => {
    if (focus < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  // Button WebGL hover light
  useEffect(() => {
    const el = btnRef.current;
    const cv = fxRef.current;
    if (!el || !cv) return;
    const enter = () => (live.current.hot = true);
    const leave = () => (live.current.hot = false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focus", enter);
    el.addEventListener("blur", leave);
    const off = () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focus", enter);
      el.removeEventListener("blur", leave);
    };
    if (matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return off;
    const gl = cv.getContext("webgl", { antialias: false, depth: false, alpha: false });
    if (!gl) return off;
    const sh = (type: number, src: string) => {
      const x = gl.createShader(type)!;
      gl.shaderSource(x, src);
      gl.compileShader(x);
      return x;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FX_SHADER));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return off;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const c of "RQEABCDTHKMPSIZWLOX") U[c] = gl.getUniformLocation(prog, c);
    const cols = FX.colors.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255));
    const s = { t: Math.random() * 20, h: 0, k: 0, p: 0, x: 0, y: 0, tx: 0, ty: 0, ex: 0, ey: 0 };
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [((e.clientX - r.left) / r.height) * 2 - r.width / r.height, 1 - ((e.clientY - r.top) / r.height) * 2];
    };
    const penter = (e: PointerEvent) => {
      [s.tx, s.ty] = at(e);
      if (s.p < 0.01) [s.ex, s.ey] = at(e);
    };
    const pmove = (e: PointerEvent) => ([s.tx, s.ty] = at(e));
    const pdown = () => (s.k = 1);
    el.addEventListener("pointerenter", penter);
    el.addEventListener("pointermove", pmove);
    el.addEventListener("pointerdown", pdown);
    let raf = 0;
    let last = 0;
    let on = false;
    const frame = (now: number) => {
      const o = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * dpr);
      const h = Math.round(el.clientHeight * dpr);
      if (w && h) {
        const hot = el.matches(":hover, :focus-visible") ? 1 : 0;
        s.h += (hot - s.h) * (1 - Math.exp(-o * 8));
        s.k *= Math.exp(-o * 4);
        s.t += o * FX.speed * (1 + (FX.boost - 1) * s.h);
        if (!el.matches(":hover")) {
          s.tx = hot ? 0 : Math.sin(s.t * 0.6) * (w / h - 1) * 0.8;
          s.ty = hot ? 0 : Math.cos(s.t * 0.45) * 0.35;
          if (hot && s.p < 0.01) s.ex = s.ey = 0;
        }
        const f = 1 - Math.exp(-o * FX.follow);
        s.x += (s.tx - s.x) * f;
        s.y += (s.ty - s.y) * f;
        s.p = Math.min(1, Math.max(0, s.p + (hot ? o : -o * 1.6) / FX.fill));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(U.R, w, h);
        gl.uniform2f(U.Q, s.x, s.y);
        gl.uniform2f(U.E, s.ex, s.ey);
        "ABCD".split("").forEach((c, m) => gl.uniform3f(U[c], cols[m][0], cols[m][1], cols[m][2]));
        const v = [s.t, s.h, s.k, 3, s.p * s.p * (3 - 2 * s.p), FX.scale, FX.intensity, 0, FX.rim, FX.lens, 1, 0];
        [..."THKMPSIZWLOX"].forEach((c, m) => gl.uniform1f(U[c], v[m]));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        el.classList.add("is-gl");
      }
      raf = on ? requestAnimationFrame(frame) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      off();
      el.removeEventListener("pointerenter", penter);
      el.removeEventListener("pointermove", pmove);
      el.removeEventListener("pointerdown", pdown);
      el.classList.remove("is-gl");
    };
  }, []);

  const focused = focus >= 0 && lay ? tiles[lay.img[focus]] : null;

  return (
    <section
      ref={rootRef}
      aria-label="Interactive 3D NEXBIZ platform showcase"
      className={`relative flex min-h-[560px] w-full items-center justify-center overflow-hidden px-5 text-white ${className}`}
      style={{ height, background }}
    >
      <style>{CSS}</style>

      {/* Live obsidian black / smoky grey Aurora flowing behind the 3D sphere */}
      {liveAurora && <AuroraAtmosphere starCount={42} speedMultiplier={1.0} pulseDuration={11} />}

      {/* Subtle dark edge vignette around the copy so foreground stays effortless to read */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background: "radial-gradient(circle at center, rgba(4,5,7,0.42) 0%, transparent 56%)",
        }}
        aria-hidden="true"
      />

      <div
        ref={fieldRef}
        className="absolute inset-0 cursor-grab touch-pan-y select-none transition-opacity duration-700"
        style={{ perspective: lay ? `${lay.F}px` : undefined, opacity: lay ? 1 : 0, zIndex: focused ? 4 : 1 }}
      >
        <div className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transformStyle: "preserve-3d" }}>
          {lay?.lat.map((_, i) => {
            const tile = tiles[lay.img[i]];
            return (
              <div
                key={i}
                ref={(el) => {
                  tileEls.current[i] = el;
                }}
                data-tile={i}
                role="button"
                tabIndex={0}
                aria-label={tile.title ? `Preview ${tile.title}` : "Preview platform tile"}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setFocus(i);
                  }
                }}
                className="ct-tile"
                style={{ width: lay.w, height: lay.h, left: -lay.w / 2, top: -lay.h / 2, visibility: "hidden", cursor: "pointer" }}
              >
                <img
                  src={tile.src}
                  alt={tile.title || "NEXBIZ showcase"}
                  draggable={false}
                  decoding="async"
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    if (!imgEl.dataset.fallback) {
                      imgEl.dataset.fallback = "1";
                      imgEl.src = FALLBACK_TILE_SRC;
                    }
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {focused && (
        <div
          className="absolute inset-0 z-[5] flex cursor-zoom-out flex-col items-center justify-center gap-4 bg-black/80 p-6 backdrop-blur-md"
          onClick={() => setFocus(-1)}
          role="dialog"
          aria-modal="true"
          aria-label={focused.title || "NEXBIZ showcase preview"}
        >
          <button
            type="button"
            onClick={() => setFocus(-1)}
            aria-label="Close preview"
            className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-slate-200 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
          <img
            src={focused.src}
            alt={focused.title || ""}
            onError={(e) => {
              const imgEl = e.currentTarget;
              if (!imgEl.dataset.fallback) {
                imgEl.dataset.fallback = "1";
                imgEl.src = FALLBACK_TILE_SRC;
              }
            }}
            className="w-[min(720px,86vw)] rounded-xl border border-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]"
            style={{ animation: "ct-in .42s cubic-bezier(.22,1,.36,1) both" }}
          />
          {(focused.title || focused.tag) && (
            <div className="text-center" style={{ animation: "ct-in .42s cubic-bezier(.22,1,.36,1) .06s both" }}>
              {focused.title && <div className="text-base font-medium text-white">{focused.title}</div>}
              {focused.tag && <div className="mt-1 font-mono text-xs tracking-wide text-slate-400">{focused.tag}</div>}
            </div>
          )}
        </div>
      )}

      <div
        ref={copyRef}
        className="relative z-[3] flex max-w-2xl flex-col items-center gap-4 px-4 text-center transition-opacity duration-300"
        style={{ opacity: focused ? 0 : 1, pointerEvents: focused ? "none" : undefined }}
      >
        {badge && (
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-300 backdrop-blur-md">
            {badge}
          </span>
        )}
        {headingTag === "h1" ? (
          <h1 className="m-0 text-[clamp(26px,2.8vw+12px,44px)] font-semibold leading-[1.15] tracking-[-0.025em] text-slate-50">
            {title}
          </h1>
        ) : (
          <h2 className="m-0 text-[clamp(22px,2.5vw+12px,38px)] font-semibold leading-[1.2] tracking-[-0.02em] text-slate-50">
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="m-0 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            {subtitle}
          </p>
        )}
        <a
          ref={btnRef}
          href={href}
          onClick={(e) => {
            if (onCtaClick) {
              e.preventDefault();
              onCtaClick();
            }
          }}
          className="ct-btn relative isolate mt-1 inline-flex items-center overflow-hidden rounded-full no-underline"
        >
          <canvas ref={fxRef} className="ct-fx" aria-hidden="true" />
          <span className="ct-av grid flex-none place-items-center overflow-hidden rounded-full" aria-hidden="true">
            {typeof avatar === "string" ? <img src={avatar} alt="" className="size-full object-cover" /> : (avatar ?? NEXBIZ_MARK)}
          </span>
          <span className="grid justify-items-start gap-[calc(var(--h)*.04)] text-left">
            <span className="ct-lab inline-flex items-center gap-1.5 whitespace-nowrap">
              {ctaLabel}
              <ArrowUpRight className="h-5 w-5 text-slate-800" />
            </span>
            <span className="ct-sub whitespace-nowrap">{ctaSub}</span>
          </span>
        </a>
        {secondaryActions && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            {secondaryActions}
          </div>
        )}
      </div>
    </section>
  );
}

export default ClosingTiles;
