"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Region, Symptom } from "@/lib/content";
import { Stage, Studio } from "./stage";

type Props = { region: Region | null; symptom: Symptom | null; still: boolean; onPick: (y: number) => void; onReady?: () => void };
// Which parts of the figure belong to each department.
const PARTS: Record<string, string[]> = { heart: ["heart", "arteries", "veins"], brain: ["brain"], lungs: ["lungs", "lobes"], digestive: ["stomach", "liver", "small_intestine", "large_intestine"], women: ["bladder"] };
const FILES = ["/models/figure-skin.glb", "/models/figure-bones.glb", "/models/figure-organs.glb", "/models/figure-lungs.glb"];
useGLTF.preload(FILES);
const PIVOT = 0.09, HALF = Math.tan((13 * Math.PI) / 180);

function Man({ region, symptom, still, onPick }: Props) {
  const files = useGLTF(FILES);
  const camera = useThree((s) => s.camera), gl = useThree((s) => s.gl);
  const group = useRef<THREE.Group>(null), drag = useRef({ x: 0, on: false, moved: 0, yaw: 0, v: 0 });
  const look = useRef({ y: 0.77, near: 1.95, yaw: 0 });
  const g = useMemo(() => ({ uAt: { value: new THREE.Vector4(0, 1, 0, 0.1) }, uGlow: { value: 0 }, uOne: { value: 0 } }), []);
  const meshes = useMemo(() => files.flatMap((f, i) => {
    const out: { name: string; kind: "skin" | "bone" | "organ"; geo: THREE.BufferGeometry; matrix: THREE.Matrix4; mat: THREE.Material; u: { uOn: { value: number }; uShow: { value: number } } }[] = [];
    f.scene.updateMatrixWorld(true);
    f.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const kind = (["skin", "bone", "organ", "organ"] as const)[i], u = { uOn: { value: 0 }, uShow: { value: 0 } };
      const common = `varying vec3 vP; uniform vec4 uAt; uniform float uGlow, uOne, uOn, uShow;`;
      const mat = kind === "skin"
        ? new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...g, ...u },
          vertexShader: `varying vec3 vN, vV, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vec4 v = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }`,
          // Glass: almost clear face on, denser and darker where the body turns away.
          fragmentShader: `varying vec3 vN, vV, vP; void main(){ vec3 n = normalize(vN); float f = 1. - abs(dot(n, normalize(vV))); float s = pow(max(dot(reflect(-normalize(vV), n), normalize(vec3(-.45, .55, .7))), 0.), 26.);
 vec3 c = mix(vec3(.62, .80, .76), vec3(.035, .19, .18), pow(f, 1.5)); gl_FragColor = vec4(mix(c, vec3(1.), s * .85), .07 + .62 * pow(f, 2.3) + s * .42);
 #include <colorspace_fragment>
 }` })
        : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: kind === "bone" ? 0.5 : 0.3, clearcoat: kind === "bone" ? 0.15 : 0.7, clearcoatRoughness: 0.28, transparent: true });
      if (kind !== "skin") mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, g, u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (modelMatrix * vec4(position, 1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${common} varying vec3 vL;`.replace(" varying vec3 vL;", ""))
          .replace("#include <color_fragment>", `#include <color_fragment>
 float grey = dot(diffuseColor.rgb, vec3(.3, .5, .2));
 // Parts that are not being talked about turn pale, so the one that matters keeps its colour.
 diffuseColor.rgb = mix(mix(vec3(grey), vec3(.74, .82, .80), .55), diffuseColor.rgb * 1.12, uOn);
 vec3 gp = vP; if (uOne < .5) gp.x = abs(gp.x); float heat = uGlow * (1. - smoothstep(uAt.w * .25, uAt.w, distance(gp, uAt.xyz)));
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .05, .06), heat * .8); diffuseColor.a = clamp(uShow + heat * .5, 0., 1.);`)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.75, .06, .05) * heat * .16;");
      };
      out.push({ name: i === 3 ? "lobes" : o.name, kind, geo: m.geometry, matrix: m.matrixWorld.clone(), mat, u });
    });
    return out;
  }), [files, g]);
  useEffect(() => () => meshes.forEach((m) => m.mat.dispose()), [meshes]);

  // Drag to turn him around.
  useEffect(() => {
    const el = gl.domElement, d = drag.current;
    const down = (e: PointerEvent) => { d.on = true; d.x = e.clientX; d.moved = 0; };
    const move = (e: PointerEvent) => { if (!d.on) return; const dx = e.clientX - d.x; d.x = e.clientX; d.moved += Math.abs(dx); d.v = dx * 0.009; d.yaw += d.v; };
    const up = () => { d.on = false; };
    el.style.touchAction = "pan-y"; el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, [gl]);
  useEffect(() => { drag.current.yaw = 0; drag.current.v = 0; }, [region]);

  useFrame((s, dt) => {
    const k = still ? 1 : 1 - Math.exp(-dt * 3.6), quick = still ? 1 : 1 - Math.exp(-dt * 6), d = drag.current, l = look.current;
    const back = region?.id === "back", bones = region?.show === "bones", mine = symptom ? PARTS[symptom.to] : undefined, all = !symptom || !mine || symptom.to === "emergency";
    l.y += ((region?.at[1] ?? 0.77) - l.y) * k; l.near += ((region?.near ?? 1.95) - l.near) * k;
    if (!d.on) { d.yaw += d.v; d.v *= 0.94; }
    l.yaw += ((back ? Math.PI : 0) + d.yaw + (still || d.on ? 0 : s.pointer.x * 0.3 + Math.sin(s.clock.elapsedTime * 0.5) * (region ? 0.12 : 0.35)) - l.yaw) * quick;
    if (group.current) group.current.rotation.y = l.yaw;
    const dist = l.near / 2 / HALF / Math.min(1, s.size.width / s.size.height / 0.62);
    camera.position.set(0, l.y + 0.02, PIVOT + dist); camera.lookAt(0, l.y, PIVOT);
    for (const m of meshes) {
      const on = m.kind === "bone" ? (bones ? 1 : 0) : bones ? 0 : all ? 1 : mine!.includes(m.name) ? 1 : 0;
      const show = m.kind === "bone" ? (bones ? 1 : region ? 0.16 : 0.3) : bones ? 0 : m.name === "lobes" ? (!on ? 0.1 : all ? 0.45 : 0.86) : on ? 1 : 0.42;
      m.u.uOn.value += (on - m.u.uOn.value) * quick; m.u.uShow.value += (show - m.u.uShow.value) * quick;
      if (m.kind !== "skin") m.mat.depthWrite = m.u.uShow.value > 0.5; // faint parts must not hide what is behind them
    }
    if (symptom?.glow) { const [x, y, z, r] = symptom.glow; g.uAt.value.set(x, y, z, r); g.uOne.value = symptom.one ? 1 : 0; }
    g.uGlow.value += ((symptom?.glow ? 0.82 + (still ? 0 : Math.sin(s.clock.elapsedTime * 3.4) * 0.18) : 0) - g.uGlow.value) * quick;
  });
  const pick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (drag.current.moved < 8) onPick(e.point.y); };
  return (
    <group position={[0, 0, PIVOT]}><group ref={group}><group position={[0, 0, -PIVOT]}>
      {meshes.map((m) => <mesh key={m.kind + m.name} geometry={m.geo} material={m.mat} matrix={m.matrix} matrixAutoUpdate={false} renderOrder={m.kind === "skin" ? 4 : m.name === "lobes" ? 3 : m.kind === "bone" ? 2 : 1} onClick={m.kind === "skin" ? pick : undefined} onPointerOver={m.kind === "skin" ? () => { gl.domElement.style.cursor = "pointer"; } : undefined} onPointerOut={m.kind === "skin" ? () => { gl.domElement.style.cursor = "grab"; } : undefined} />)}
    </group></group></group>
  );
}

export default function Figure({ onReady, ...props }: Props) {
  return (
    <Stage onReady={onReady} className="absolute inset-0 [mask-composite:intersect] [mask-image:linear-gradient(transparent,#000_5%,#000_94%,transparent),linear-gradient(90deg,transparent_4%,#000_15%,#000_85%,transparent_96%)]" camera={{ fov: 26, near: 0.1, far: 30 }}>
      <Studio strength={1} />
      <directionalLight position={[-3, 4, 4]} intensity={2.2} /><directionalLight position={[3, 1, -3]} intensity={1.2} color="#d8fff4" />
      <Man {...props} />
    </Stage>
  );
}
