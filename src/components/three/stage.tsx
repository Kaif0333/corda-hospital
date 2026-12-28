"use client";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BufferGeometry, Mesh, OrthographicCamera, PMREMGenerator, type Material, type WebGLRenderer, type WebGLRenderTarget } from "three";

const STUDIO = 128; // size of the reflected room, in pixels
let webgl: boolean | undefined;
function hasWebGL() {
  if (webgl === undefined) {
    try { const c = document.createElement("canvas"); const g = c.getContext("webgl2"); webgl = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { webgl = false; }
  }
  return webgl;
}
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}

/**
 * three.js blurs the studio lighting with a large shader and compiles it in the foreground, which froze the page for half a second.
 * This compiles the same shader in the background first. It reaches into private parts of PMREMGenerator (three 0.182): if they change, the scene still works, with the pause.
 */
async function prepareLight(gl: WebGLRenderer, size: number) {
  const maker = new PMREMGenerator(gl) as unknown as { _setSize?: (n: number) => void; _allocateTargets?: () => WebGLRenderTarget; _ggxMaterial?: Material | null; dispose: () => void };
  if (!maker._setSize || !maker._allocateTargets) return () => {};
  maker._setSize(size);
  const target = maker._allocateTargets(), before = gl.getRenderTarget();
  if (maker._ggxMaterial) {
    gl.setRenderTarget(target);
    const ready = gl.compileAsync(new Mesh(new BufferGeometry(), maker._ggxMaterial), new OrthographicCamera());
    gl.setRenderTarget(before);
    await ready;
  }
  return () => { target.dispose(); maker.dispose(); };
}
/** Holds the scene back until its lighting can be made without a pause. */
function Lit({ children }: { children: ReactNode }) {
  const gl = useThree((s) => s.gl), [lit, setLit] = useState(false);
  useEffect(() => {
    let on = true, clear = () => {};
    const go = () => { if (on) setLit(true); };
    prepareLight(gl, STUDIO).then((c) => { clear = c; if (!on) c(); go(); }, go);
    return () => { on = false; clear(); };
  }, [gl]);
  return lit ? children : null;
}

/** Compiles the scene's materials in the background, so the page never freezes while the graphics card prepares. */
function Warm({ done }: { done: () => void }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  useEffect(() => {
    let on = true;
    const end = () => { if (on) done(); };
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    gl.compileAsync(scene, camera).then(end, end);
    return () => { on = false; };
  }, [gl, scene, camera, done]);
  return null;
}

/** A canvas that mounts shortly before it scrolls into view, fades in once drawn, pauses when it leaves, and falls back without WebGL. */
export function Stage({ children, fallback = null, className = "", active = true, onReady, onSlow, ...props }: { children: ReactNode; fallback?: ReactNode; className?: string; /** False pauses drawing while something else covers the canvas. */ active?: boolean; onReady?: () => void; /** The device cannot keep up even at the lowest quality. */ onSlow?: () => void } & Omit<CanvasProps, "children" | "fallback" | "className">) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, set] = useState({ near: false, seen: false, ok: true });
  const [sharp, setSharp] = useState(1.5), [warm, setWarm] = useState(false), [drawn, setDrawn] = useState(false);
  const done = useCallback(() => setWarm(true), []);
  const slow = useRef(0);
  // Trade sharpness for smoothness first. Two more bad seconds at the lowest setting mean this device should not run the scene.
  const onDecline = ({ fps }: { fps: number }) => {
    if (Math.min(sharp, devicePixelRatio) > 1) setSharp((v) => Math.max(1, v - 0.25));
    else if (fps < 22 && ++slow.current === 2) onSlow?.();
  };
  useEffect(() => {
    if (!warm || !state.seen || drawn) return;
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => { id = requestAnimationFrame(() => { setDrawn(true); onReady?.(); }); }); });
    return () => cancelAnimationFrame(id);
  }, [warm, state.seen, drawn, onReady]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => set((s) => ({ ...s, near: s.near || e.isIntersecting, ok: s.near ? s.ok : hasWebGL() })), { rootMargin: "500px" });
    const vis = new IntersectionObserver(([e]) => set((s) => ({ ...s, seen: e.isIntersecting })));
    io.observe(ref.current!); vis.observe(ref.current!);
    return () => { io.disconnect(); vis.disconnect(); };
  }, []);
  return (
    <div ref={ref} className={`transition-opacity duration-500 ${drawn || !state.ok ? "" : "opacity-0"} ${className}`} data-drawn={drawn || undefined} aria-hidden="true">
      {!state.ok ? fallback : state.near && (
        <Guard fallback={fallback}>
          <Canvas flat dpr={[1, sharp]} frameloop={state.seen && warm && (active || !drawn) ? "always" : "never"} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} {...props}>{warm && <PerformanceMonitor ms={200} iterations={5} bounds={() => [48, 120]} onDecline={onDecline} />}<Lit>{children}<Warm done={done} /></Lit></Canvas>
        </Guard>
      )}
    </div>
  );
}

export function Studio({ strength = 1 }: { strength?: number }) {
  return (
    <Environment resolution={STUDIO} frames={1}>
      <color attach="background" args={["#6f7c79"]} />
      <Lightformer intensity={3 * strength} position={[0, 5, 2]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
      <Lightformer intensity={2.2 * strength} position={[-5, 1.5, 3]} scale={[2, 6, 1]} rotation-y={Math.PI / 2.4} />
      <Lightformer intensity={1.6 * strength} position={[5, 0, 3]} scale={[1.5, 7, 1]} rotation-y={-Math.PI / 2.4} />
      <Lightformer intensity={1.2 * strength} position={[0, 0, 6]} scale={[6, 1, 1]} rotation-y={Math.PI} />
    </Environment>
  );
}
