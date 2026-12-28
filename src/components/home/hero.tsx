"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BEAT, ecg } from "@/lib/beat";
import { departmentBySlug } from "@/lib/departments";
import { isComputer } from "@/lib/motion";
import { chambers, newDrive } from "../three/heart-drive";
import { useStill } from "../use-still";
import { createLens, CROP } from "./lens";

const Heart = dynamic(() => import("../three/heart"), { ssr: false });

// Where each organ sits in the photograph, as fractions of its width and height.
const spots = [
  { slug: "brain", u: 0.661, v: 0.165 }, { slug: "heart", u: 0.682, v: 0.475 }, { slug: "lungs", u: 0.63, v: 0.5 }, { slug: "lungs", u: 0.722, v: 0.53 },
  { slug: "digestive", u: 0.662, v: 0.665 }, { slug: "digestive", u: 0.664, v: 0.84 },
];
// The route the lens takes by itself, until somebody moves it.
const route = [[0.682, 0.48], [0.632, 0.52], [0.662, 0.67], [0.664, 0.84], [0.7, 0.6]] as const;
const shortRoute = [[0.682, 0.475], [0.63, 0.46], [0.665, 0.5], [0.715, 0.46]] as const; // on a tall screen the words cover his stomach
const HEART = [0.683, 0.487] as const;
const depths = [{ id: "muscle", label: "Muscle", to: [0, 0] }, { id: "organs", label: "Organs", to: [1, 0] }, { id: "bone", label: "Bone", to: [1, 1] }] as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// On a computer the window can have any shape, so the heart takes the room that the words leave: beside them or above them, wherever it can be larger.
// `reach` is how far it extends from its centre (left, right, up, down), as parts of its size.
const SHUT = [0.46, 0.5, 0.6, 0.46] as const, OPENED = [1.2, 0.48, 0.6, 0.46] as const;
function room(words: HTMLElement, vw: number, vh: number, reach: readonly [number, number, number, number], size: number, x: number, edge: number) {
  const [l, r, u, d] = reach, unit = Math.min(0.74 * vh, 0.82 * vw), [title, text] = words.firstElementChild!.children as unknown as HTMLElement[];
  const free = title.offsetTop, from = Math.max(title.offsetLeft + title.offsetWidth, text.offsetLeft + text.offsetWidth) + 24;
  const over = Math.min(size * unit, (free - 24) / (u + d), (vw - 2 * edge) / (l + r)), next = Math.min(size * unit, (vw - edge - from) / (l + r));
  if (over > next) return { size: over / unit, x: 0.5 + ((l - r) * over) / 2 / vw, y: (free + (u - d) * over) / 2 / vh };
  return { size: next / unit, x: clamp(x, (from + l * next) / vw, (vw - edge - r * next) / vw), y: 0.51 };
}
// On a computer the line from an organ to its name may slope, so that the name stays clear of the three buttons: above them, or beside them where they stand at the top.
function pointer(x: number, y: number, end: number, vh: number, buttons: HTMLElement, left: boolean) {
  const { offsetLeft: bx, offsetTop: by, offsetHeight: bh } = buttons, meets = !left && end + 175 > bx && y > by - 38 && y < by + bh + 38, low = by > vh / 2;
  const dx = (left ? end : Math.max(x + 30, meets && !low ? bx - 175 : end)) - x, dy = meets && low ? by - 38 - y : 0;
  return `left:${x}px;top:${y}px;--dx:${dx}px;--dy:${dy}px;--long:${Math.hypot(dx, dy)}px;--slope:${Math.atan2(dy, dx)}rad`;
}
// Where each chamber's name sits next to its point. In a narrow window they move apart.
const sides = [
  "left-3.5 max-[56rem]:left-auto max-[56rem]:right-3.5 max-[56rem]:top-2.5 computer:max-[72rem]:left-auto computer:max-[72rem]:right-3.5 computer:max-[72rem]:top-2.5",
  "left-3.5 max-[56rem]:left-auto max-[56rem]:right-3.5 max-[56rem]:-top-2 computer:max-[72rem]:left-auto computer:max-[72rem]:right-3.5 computer:max-[72rem]:-top-2",
  "left-3.5 max-[56rem]:left-0 max-[56rem]:-translate-x-1/2 max-[56rem]:top-6 computer:max-[72rem]:left-0 computer:max-[72rem]:-translate-x-1/2 computer:max-[72rem]:top-6",
  "left-3.5 max-[56rem]:left-0 max-[56rem]:-translate-x-1/2 max-[56rem]:-top-6 computer:max-[72rem]:left-0 computer:max-[72rem]:-translate-x-1/2 computer:max-[72rem]:-top-6",
];
const picture = (src: string) => { const i = new window.Image(); i.src = src; return i.decode().then(() => i); };

function drawTrace(c: HTMLCanvasElement, t: number) {
  const g = c.getContext("2d")!, r = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 2; g.lineJoin = "round";
  const speed = Math.max(260, w / (BEAT * 5.2)), head = (t * speed) % (w * 1.12), y = (at: number) => h * 0.62 - ecg(at) * h * 0.5;
  // Drawn in short pieces so the oldest part can fade, the way a ward monitor does.
  for (let d = 0; d < w; d += 24) {
    const a = (1 - d / w) ** 1.4; if (a < 0.02) break;
    g.strokeStyle = `rgba(255,92,92,${a * 0.95})`; g.beginPath();
    for (let k = 0, was = -1; k <= 25; k += 1.5) { let x = head - d - k; if (x < 0) x += w * 1.12; if (was < 0 || x > was) g.moveTo(x, y(t - (d + k) / speed)); else g.lineTo(x, y(t - (d + k) / speed)); was = x; }
    g.stroke();
  }
  g.fillStyle = "#ff8d85"; g.shadowColor = "#ff5c5c"; g.shadowBlur = 16; g.beginPath(); g.arc(head, y(t), 4, 0, 7); g.fill(); g.shadowBlur = 0;
}

export function Hero() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null), man = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null), trace = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null), beats = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null), heartBox = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), layers = useRef<HTMLDivElement>(null), names = useRef<(HTMLElement | null)[]>([]), stand = useRef<HTMLDivElement>(null), nameBox = useRef<HTMLDivElement>(null);
  const drive = useRef(newDrive()), depth = useRef<readonly [number, number]>([1, 0]), aim = useRef<{ x: number; y: number; t: number } | null>(null), found = useRef(-1);
  const [mode, setMode] = useState<(typeof depths)[number]["id"]>("organs"), [spot, setSpot] = useState(-1), [load, setLoad] = useState(false), [beating, setBeating] = useState(false), [ready, setReady] = useState(false);
  const live = useCallback(() => setReady(true), []);
  const still = useStill(), router = useRouter();

  useEffect(() => {
    const box = stage.current!, sec = section.current!, cv = canvas.current!, computer = isComputer(), narrow = matchMedia("(width < 56rem)");
    let lens: ReturnType<typeof createLens> = null, id = 0, on = true, last = 0, born = 0, slow = 0, frames = 0;
    const cur = { u: 0.682, v: 0.48, o: depth.current[0], b: depth.current[1], tx: 0, ty: 0, hx: 0, hy: 0 };
    const idle = still ? undefined : setTimeout(() => setLoad(true), 2200);
    (async () => {
      const img = man.current!;
      try {
        if (!img.complete) await new Promise((ok, no) => { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", no, { once: true }); });
        const [mus, org, bon, mask] = await Promise.all(["muscles", "organs", "bones", "mask"].map((n) => picture(`/media/hero/${n}.webp`)));
        if (on) lens = createLens(cv, { man: img, mus, org, bon, mask }, computer);
      } catch { /* the photograph and its still lens stay as they are */ }
    })();
    const show = (el: HTMLElement | null, k: number, move = 0) => { if (!el) return; el.style.opacity = String(k); el.style.visibility = k < 0.01 ? "hidden" : "visible"; el.style.transform = move ? `translateY(${move}px)` : ""; };

    const tick = (now: number) => {
      id = requestAnimationFrame(tick);
      const r = sec.getBoundingClientRect(), vh = box.clientHeight, vw = box.clientWidth;
      if (r.bottom < -50 || document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      const p = still ? 0 : clamp(-r.top / Math.max(1, r.height - vh)), t = now / 1000, upright = vw / vh < 0.9, tall = upright || (computer && narrow.matches);
      const f = frame.current!, F: [number, number, number, number] = [f.offsetLeft, f.offsetTop, f.offsetWidth, f.offsetHeight];
      // On a computer he stands at one side of a wide screen. As the lens opens, the camera moves over until he fills the middle, as he does on a phone.
      const shut = computer ? room(beats.current!, vw, vh, SHUT, 1, 0.67, 16) : { size: tall ? 0.86 : 1, x: tall ? 0.5 : 0.67, y: tall ? 0.33 : 0.51 };
      const wide = computer ? room(inside.current!, vw, vh, OPENED, 0.86, 0.76, 48) : { size: 0, x: tall ? 0.66 : 0.76, y: shut.y };
      if (computer) F[0] += (vw * 0.5 - F[0] - 0.672 * F[2]) * step(0.015, 0.16, p);
      const k = (rate: number) => 1 - Math.exp(-dt * rate);

      // Where to look: at the pointer if it moved lately, otherwise along the route.
      const a = aim.current, held = a && (still || now - a.t < 2600);
      let gu: number = route[0][0], gv: number = route[0][1];
      if (held) { gu = (a.x - F[0]) / F[2]; gv = (a.y - F[1]) / F[3]; }
      else if (!still) { const R: readonly (readonly [number, number])[] = tall ? shortRoute : route, s = Math.max(0, now - (born || now)) / 2900, i = Math.floor(s), e = step(0.45, 1, s - i), A = R[i % R.length], B = R[(i + 1) % R.length]; gu = mix(A[0], B[0], e); gv = mix(A[1], B[1], e); if (computer) gv = Math.min(gv, (vh - F[1]) / F[3] - 0.105); /* the lens does not sink below the screen */ }
      if (p > 0.02) { const z = step(0.02, 0.12, p); gu = mix(gu, HEART[0], z); gv = mix(gv, HEART[1], z); }
      cur.u += (gu - cur.u) * k(held ? 11 : 5); cur.v += (gv - cur.v) * k(held ? 11 : 5);
      const deepen = step(0.01, 0.1, p);
      cur.o += (Math.max(depth.current[0], deepen) - cur.o) * k(7); cur.b += (depth.current[1] * (1 - deepen) - cur.b) * k(7);
      const nx = a && held ? (a.x / vw - 0.5) * 2 : 0, ny = a && held ? (a.y / vh - 0.5) * 2 : 0;
      cur.tx += (nx - cur.tx) * k(3); cur.ty += (ny - cur.ty) * k(3);

      const dark = step(0.25, 0.35, p), zoom = 1 + 0.3 * step(0, 0.2, p) + 2.9 * step(0.1, 0.38, p) ** 1.5, grow = step(0.02, 0.2, p);
      if (lens) {
        if (!born) { born = now; cv.style.opacity = "1"; }
        const open = still ? 1 : 1 - (1 - clamp((now - born) / 1500)) ** 4, r0 = Math.max(84, F[3] * (tall ? 0.135 : 0.19));
        if (dark < 1) {
          lens.draw({ w: vw, h: vh, frame: F, zoom, focus: [HEART[0], HEART[1]], lens: [F[0] + (HEART[0] + (cur.u - HEART[0]) * zoom) * F[2], F[1] + (HEART[1] + (cur.v - HEART[1]) * zoom) * F[3], r0 * open + grow * grow * Math.hypot(vw, vh) * 1.5], depth: [1, cur.o, cur.b], tilt: [cur.tx * 0.0045, cur.ty * 0.003], dark, hush: grow, time: still ? 0 : t });
          if (now - born > 2500 && frames < 400) { frames++; if (dt > 0.03) slow++; if (frames % 50 === 0) { if (slow > 22) lens.softer(); slow = 0; } }
        }
        cv.style.visibility = dark < 1 ? "visible" : "hidden";
      }
      f.style.visibility = lens && born && now - born > 900 ? "hidden" : "visible"; f.style.opacity = String(1 - dark);

      // Name the organ under the lens.
      let best = -1, near = 0.075;
      if (p < 0.04 && cur.o > 0.5 && !(tall && cur.v > 0.56)) spots.forEach((s, i) => { const d = Math.hypot((s.u - cur.u) * 1.778, s.v - cur.v); if (d < near && !(computer && F[1] + s.v * F[3] > vh - 8)) { near = d; best = i; } });
      if (best !== found.current) { found.current = best; setSpot(best); }
      if (tag.current && best >= 0) {
        const x = F[0] + spots[best].u * F[2], y = F[1] + spots[best].v * F[3], end = tall ? 20 : Math.min(vw - 210, F[0] + 0.868 * F[2]);
        if (computer) { const left = upright && narrow.matches; tag.current.dataset.side = left ? "left" : "right"; tag.current.style.cssText = pointer(x, y, left ? 20 : Math.min(vw - 210, F[0] + 0.868 * F[2]), vh, layers.current!, left); }
        else tag.current.style.cssText = tall ? `left:${end}px;top:${y}px;width:${Math.max(30, x - end)}px` : `left:${x}px;top:${y}px;width:${Math.max(30, end - x)}px`;
      }

      show(intro.current, 1 - step(0.015, 0.1, p), -90 * step(0, 0.12, p));
      show(beats.current, step(0.41, 0.47, p) * (1 - step(0.61, 0.66, p)), 50 * (1 - step(0.41, 0.48, p)) - 50 * step(0.6, 0.67, p));
      show(inside.current, step(0.8, 0.86, p), 50 * (1 - step(0.8, 0.87, p)));
      if (p > 0.015) setLoad(true);
      const D = drive.current, open = step(0.66, 0.82, p), arrive = step(0.26, 0.42, p);
      D.size = mix(0.13 * F[3] * 3 / (0.74 * vh), shut.size, arrive) * mix(1, computer ? wide.size / shut.size : tall ? 0.7 : 0.86, open);
      D.x = mix((F[0] + HEART[0] * F[2]) / vw, mix(shut.x, wide.x, open), arrive); D.y = mix((F[1] + HEART[1] * F[3]) / vh, mix(shut.y, wide.y, open), arrive);
      cur.hx += (nx - cur.hx) * k(2.5); cur.hy += (ny - cur.hy) * k(2.5);
      D.turn = mix(-0.35, 0.12, arrive) + 0.1 * open - 0.3 * step(0.45, 0.66, p) * (1 - open); D.open = open; D.px = cur.hx; D.py = cur.hy;
      show(heartBox.current, step(0.255, 0.33, p));
      if (stand.current) { const z = D.size * Math.min(vh * 0.8, vw * 0.9); stand.current.style.width = `${z}px`; stand.current.style.transform = `translate(${D.x * vw - z / 2}px, ${D.y * vh - z / 2}px)`; }
      if (nameBox.current) nameBox.current.style.opacity = String(step(0.83, 0.88, p));
      const pulse = step(0.38, 0.44, p) * (1 - step(0.62, 0.68, p));
      if (trace.current) { trace.current.style.opacity = String(pulse); if (pulse > 0) drawTrace(trace.current, performance.now() / 1000); }
      setBeating(p > 0.22);
    };
    id = requestAnimationFrame(tick);
    return () => { on = false; cancelAnimationFrame(id); clearTimeout(idle); lens?.destroy(); };
  }, [still]);

  const point = (e: React.PointerEvent) => { const r = stage.current!.getBoundingClientRect(); aim.current = { x: e.clientX - r.x, y: e.clientY - r.y, t: performance.now() }; };
  const s = spot >= 0 ? departmentBySlug(spots[spot].slug)! : null;

  return (
    <section ref={section} aria-label="Welcome" className="on-dark relative h-[560svh] bg-night text-white motion-reduce:h-auto">
      <div ref={stage} className="sticky top-0 h-svh min-h-[36rem] overflow-hidden motion-reduce:relative" onPointerMove={point} onPointerDown={point} onClick={(e) => { if (s && !(e.target as Element).closest("a,button")) router.push(`/departments/${s.slug}`); }} style={{ cursor: s ? "pointer" : undefined }}>
        <div ref={frame} className="hero-frame absolute">
          <Image ref={man} src="/media/hero/man.webp" alt="A man in a grey T-shirt stands by a window. A round lens over his chest shows his heart, lungs and ribs in the exact place they would be." fill preload fetchPriority="high" quality={85} sizes="(max-aspect-ratio: 9/10) 142vh, max(100vw, 178vh)" className="object-fill" />
          {/* A still version of the lens, for the first moment and for devices without 3D graphics. */}
          <div className="absolute inset-y-0" style={{ left: `${CROP.x * 100}%`, width: `${CROP.w * 100}%`, maskImage: "radial-gradient(circle 9svh at 51.800% 47.500%, #000 92%, transparent)" }} aria-hidden="true"><div className="absolute inset-0 bg-night/90" />
            {/* eslint-disable-next-line @next/next/no-img-element -- shared with the canvas, which needs the file as it is */}
            <img src="/media/hero/organs.webp" alt="" className="absolute inset-0 size-full" />
          </div>
        </div>
        {/* A new canvas each time motion is switched: the old one has handed back its graphics context. */}
        <canvas key={still ? "still" : "moving"} ref={canvas} className="absolute inset-0 size-full opacity-0 transition-opacity duration-700" aria-hidden="true" />
        <canvas ref={trace} className="pointer-events-none absolute inset-x-0 top-1/2 h-[46svh] w-full -translate-y-1/2 opacity-0 [mask-image:linear-gradient(90deg,rgb(0_0_0/0.12)_30%,#000_48%)] max-[56rem]:top-1/3 max-[56rem]:[mask-image:none]" aria-hidden="true" />
        <div ref={heartBox} className="invisible absolute inset-0 motion-reduce:hidden">
          {/* A rendered picture holds the place until the live heart is ready, and stays if the device has no 3D graphics. */}
          {load && <div ref={stand} className={`absolute left-0 top-0 aspect-square transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}><Image src="/media/organ/heart.webp" alt="" fill sizes="70vh" className="object-contain" /></div>}
          {/* Once made it stays, hidden and paused, when motion is switched off: taking it away while it is being prepared causes an error in three.js. */}
          {load && <Heart drive={drive} labels={names} active={beating && !still} onReady={live} />}
          <div className={ready ? "" : "hidden"}><div ref={nameBox} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden="true">
            {chambers.map((c, i) => <span key={c.id} ref={(el) => { names.current[i] = el; }} className="absolute left-0 top-0"><span className="absolute -left-1.5 -top-1.5 size-3 rounded-full border-2 border-white bg-emergency" /><span className={`absolute -translate-y-1/2 whitespace-nowrap rounded-[4px] ${sides[i]} bg-night/75 px-2 py-0.5 text-[0.95rem] font-semibold max-[56rem]:px-1.5 max-[56rem]:text-[0.8rem] computer:max-[72rem]:px-1.5 computer:max-[72rem]:text-[0.8rem]`}>{c.name}</span></span>)}
          </div></div>
        </div>

        {/* 1. The opening */}
        <div ref={intro} className="pointer-events-none absolute inset-0">
          <div className="shade-l absolute inset-0 max-[56rem]:hidden computer:-bottom-24" /><div className="absolute inset-x-0 bottom-0 hidden h-[62%] bg-gradient-to-t from-[#061d1b] via-[#061d1b]/88 via-62% to-transparent max-[56rem]:block" />
          <div className="wrap relative flex h-full flex-col justify-end pb-10 lg:pb-16">
            <div className="max-w-[46rem]">
              <h1 className="h1 arrive max-w-[8.500ch] max-[56rem]:max-w-none">See what <span className="min-[56rem]:whitespace-nowrap">your doctor</span> sees.</h1>
              <p className="lede arrive mt-6 max-w-[30rem] text-white/90 max-[56rem]:mt-4 computer:min-[56rem]:max-[62rem]:max-w-[26rem]" style={{ animationDelay: "0.12s" }}>Corda is a 24-hour hospital in Bengaluru: eight specialist departments, one building, and people who show you what they find.</p>
              <div className="arrive pointer-events-auto mt-8 flex flex-wrap gap-3 max-[56rem]:mt-5 max-[56rem]:gap-2" style={{ animationDelay: "0.24s" }}><Link href="/book" className="btn btn-paper max-[56rem]:px-5">Book a visit</Link><a href="#finder" className="btn btn-line max-[56rem]:px-5">Where does it hurt?</a></div>
            </div>
          </div>
          <div ref={layers} role="group" aria-label="How deep to look" className="pointer-events-auto absolute bottom-16 right-[max(1.25rem,calc((100vw-88rem)/2))] flex overflow-hidden rounded-[6px] bg-night/55 max-[56rem]:bottom-auto max-[56rem]:right-4 max-[56rem]:top-24 max-[56rem]:flex-col computer:right-[max(1.25rem,min(calc((100vw-88rem)/2),8vw))] computer:max-xl:bottom-auto computer:max-xl:top-24 computer:max-xl:flex-col">
            {depths.map((d) => <button key={d.id} type="button" aria-pressed={mode === d.id} onClick={() => { setMode(d.id); depth.current = d.to; }} className="min-h-11 px-4 font-medium transition-colors hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-ink">{d.label}</button>)}
          </div>
          <div ref={tag} className="absolute" aria-hidden="true">
            {s && isComputer() && <div key={s.slug} className="pop relative"><span className="absolute left-0 top-0 h-px w-[var(--long)] origin-left rotate-[var(--slope)] bg-white/80" /><span className="absolute -left-1 -top-1 size-2 rounded-full bg-white" /><span className="absolute left-[var(--dx)] top-[var(--dy)] -translate-y-1/2 whitespace-nowrap pl-3 in-data-[side=left]:translate-y-1.5 in-data-[side=left]:pl-0"><span className="display block text-nowrap text-[1.35rem]">{s.name}</span><span className="block text-[0.95rem] leading-tight text-white/85">Floor {s.floor}, room {s.room}</span></span></div>}
            {s && !isComputer() && <div key={s.slug} className="pop relative"><span className="absolute inset-x-0 top-0 h-px bg-white/80" /><span className="absolute -top-1 left-0 size-2 rounded-full bg-white max-[56rem]:left-auto max-[56rem]:right-0" /><span className="absolute left-full top-0 -translate-y-1/2 whitespace-nowrap pl-3 max-[56rem]:left-0 max-[56rem]:translate-y-1.5 max-[56rem]:pl-0"><span className="display block text-[1.35rem]">{s.name}</span><span className="block text-[0.95rem] leading-tight text-white/85">Floor {s.floor}, room {s.room}</span></span></div>}
          </div>
        </div>

        {/* 2. The heart, beating */}
        <div ref={beats} className="pointer-events-none invisible absolute inset-0 opacity-0 motion-reduce:!hidden">
          <div className="wrap flex h-full flex-col justify-center max-[56rem]:justify-end max-[56rem]:pb-16"><h2 className="h1 max-w-[9ch]">About 100,000 beats a day.</h2><p className="lede mt-6 max-w-[27rem] text-mist">You notice almost none of them. When one skips, races or hurts, a cardiologist here can scan your heart and go through the pictures with you in the same visit.</p></div>
        </div>

        {/* 3. Opened up */}
        <div ref={inside} className="pointer-events-none invisible absolute inset-0 opacity-0 motion-reduce:!hidden">
          <div className="wrap flex h-full flex-col justify-end pb-14 lg:pb-20"><h2 className="h2 max-w-[11ch]">Four chambers. We watch every one.</h2><p className="lede mt-5 max-w-[25rem] text-mist">An echo scan shows each valve opening and closing, live, with nothing more than a probe resting on your chest.</p><div className="pointer-events-auto mt-7"><Link href="/departments/heart" className="btn btn-paper">Visit the heart department</Link></div></div>
        </div>
      </div>

      {/* The same story without the motion */}
      <div className="wrap hidden items-center gap-12 py-24 motion-reduce:grid lg:grid-cols-2"><Image src="/media/organ/heart.webp" alt="A human heart, seen from the front" width={1200} height={1200} sizes="(max-width: 1024px) 90vw, 40vw" /><div><h2 className="h2">About 100,000 beats a day.</h2><p className="lede mt-5 text-mist">You notice almost none of them. When one skips, races or hurts, a cardiologist here can scan your heart and go through the pictures with you in the same visit.</p><Link href="/departments/heart" className="btn btn-paper mt-7">Visit the heart department</Link></div></div>
    </section>
  );
}
