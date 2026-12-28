"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Fragment, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { squeeze } from "@/lib/beat";
import { isComputer } from "@/lib/motion";
import { chambers, type Drive } from "./heart-drive";
import { Stage, Studio } from "./stage";

const MODEL = "/models/heart.glb", SKIN = ["/models/heart-col.webp", "/models/heart-nor.webp", "/models/heart-orm.webp"];
// Bitmaps are decoded away from the main thread; ordinary images would hold up a frame each.
const raw = (l: THREE.ImageBitmapLoader) => { l.setOptions({ premultiplyAlpha: "none", colorSpaceConversion: "none" }); };
useGLTF.preload(MODEL); useLoader.preload(THREE.ImageBitmapLoader, SKIN, raw);

const CENTRE = new THREE.Vector3(0.03, 0.46, -0.06), UNIT = 0.17, HINGE = new THREE.Vector3(-0.4, 0, 0.08);

/** Unpacks the compressed parts into plain coordinates around the middle of the heart, so one shader can move them all. */
function unpack(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const front: Part[] = [], back: Part[] = [], spots: Record<string, THREE.Vector3> = {};
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const src = m.geometry, n = src.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(m.matrixWorld).sub(CENTRE).divideScalar(UNIT).toArray(P, i * 3);
      v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setIndex(src.index); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", src.attributes.uv);
    g.computeBoundingBox();
    const name = o.name || o.parent!.name, key = name.replace(/^(front|back)_/, "");
    (name.startsWith("front_") ? front : back).push({ name, g, kind: /arter/.test(name) ? "artery" : /vein/.test(name) && /coronary/.test(name) ? "vein" : "tissue" });
    if (name.startsWith("back_") && ["RA", "LA", "RV", "LV"].includes(key)) { const c = g.boundingBox!.getCenter(new THREE.Vector3()); c.z = g.boundingBox!.max.z - 0.12; spots[key] = c; }
  });
  return { front, back, spots };
}
type Part = { name: string; g: THREE.BufferGeometry; kind: "tissue" | "artery" | "vein" };

function Muscle({ drive, labels, still }: { drive: RefObject<Drive>; labels?: RefObject<(HTMLElement | null)[]>; still: boolean }) {
  const { scene } = useGLTF(MODEL);
  const skin = useLoader(THREE.ImageBitmapLoader, SKIN, raw);
  const size = useThree((s) => s.size), viewport = useThree((s) => s.viewport), camera = useThree((s) => s.camera), gl = useThree((s) => s.gl);
  const parts = useMemo(() => unpack(scene), [scene]);
  const u = useMemo(() => ({ uA: { value: 0 }, uV: { value: 0 }, uOpen: { value: 0 } }), []);
  const mats = useMemo(() => {
    const [map, normalMap, orm] = skin.map((b) => new THREE.Texture(b));
    for (const t of [map, normalMap, orm]) { t.flipY = false; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true; }
    map.colorSpace = THREE.SRGBColorSpace;
    const make = (o: THREE.MeshPhysicalMaterialParameters) => {
      const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, clearcoat: 0.75, clearcoatRoughness: 0.22, envMapIntensity: 0.9, ...o });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uA, uV; varying vec3 vAt;").replace("#include <begin_vertex>", `vec3 transformed = position; vAt = position;
 float low = 1. - smoothstep(-.06, .16, position.y), high = smoothstep(-.1, .06, position.y) * (1. - smoothstep(.16, .3, position.y));
 vec3 c = vec3(.12, -.12, .03) - position; float k = low * uV;
 transformed += vec3(c.x * .095, c.y * .045, c.z * .095) * k; float t = k * -.075; vec2 e = transformed.xz - vec2(.12, .03);
 transformed.xz = vec2(.12, .03) + mat2(cos(t), sin(t), -sin(t), cos(t)) * e;
 transformed += (vec3(.0, .06, 0.) - position) * high * uA * .06;
 transformed += normal * smoothstep(.22, .4, position.y) * uV * .008;`);
        // The inner walls were hidden when the textures were made, so they get their own wet, ridged lining as the heart opens.
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform float uOpen; varying vec3 vAt; float lining = 0.; float ridges = 0.;
float hash3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
 return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
          .replace("#include <map_fragment>", `#include <map_fragment>
 lining = uOpen * (1. - smoothstep(.012, .06, dot(diffuseColor.rgb, vec3(.333))));
 if (lining > 0.) { // nothing to draw while the heart is closed
  vec3 q = vAt * vec3(17., 9., 17.) + noise3(vAt * 7.) * 1.8; ridges = 1. - abs(noise3(q) * 2. - 1.);
  vec3 wall = mix(vec3(.25, .028, .022), vec3(.56, .17, .13), ridges * .65 + noise3(vAt * 5.) * .35);
  diffuseColor.rgb = mix(diffuseColor.rgb, wall, lining);
 }`)
          .replace("#include <aomap_fragment>", THREE.ShaderChunk.aomap_fragment.replace(/float ambientOcclusion = ([^;]+);/, "float ambientOcclusion = mix($1, .42 + .5 * smoothstep(-.42, .06, vAt.z), lining);"));
        // Living tissue lets a little red light through where it turns away from us.
        s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4);\n totalEmissiveRadiance += diffuseColor.rgb * vec3(.55, .09, .06) * (.12 + rim * .7);");
      };
      return m;
    };
    const set = (o: THREE.MeshPhysicalMaterialParameters) => ({
      tissue: make({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: orm, aoMap: orm, aoMapIntensity: 1, roughness: 1, metalness: 0, ...o }),
      artery: make({ color: "#b8331f", roughness: 0.34, ...o }), vein: make({ color: "#43243f", roughness: 0.36, ...o }),
    });
    // A computer has many more points to colour in. There every part is drawn once without colour, so that whatever it hides is never worked out. It looks the same and takes a fifth less time.
    return { paint: set({}), depth: isComputer() ? set({ colorWrite: false }) : null };
  }, [skin, u, gl]);
  const draw = (p: Part) => <Fragment key={p.name}>{mats.depth && <mesh geometry={p.g} material={mats.depth[p.kind]} frustumCulled={false} renderOrder={-1} />}<mesh geometry={p.g} material={mats.paint[p.kind]} frustumCulled={false} /></Fragment>;
  const all = useRef<THREE.Group>(null), door = useRef<THREE.Group>(null), key = useRef<THREE.DirectionalLight>(null), v = useMemo(() => new THREE.Vector3(), []);
  useFrame((s) => {
    const d = drive.current, g = all.current; if (!d || !g || !door.current) return;
    const t = performance.now() / 1000, [a, b] = still ? [0, 0] : squeeze(t);
    u.uA.value = a; u.uV.value = b; u.uOpen.value = Math.min(1, d.open * 4);
    g.position.set((d.x - 0.5) * viewport.width, (0.5 - d.y) * viewport.height, 0);
    g.scale.setScalar(d.size * Math.min(viewport.height * 0.74, viewport.width * 0.82));
    g.rotation.set(0.04 + d.py * 0.16, d.turn + d.px * 0.3 + (still ? 0 : Math.sin(t * 0.35) * 0.05), 0);
    door.current.rotation.y = -d.open * 2.5; door.current.position.set(HINGE.x - d.open * 0.05, 0, HINGE.z + d.open * 0.02);
    if (key.current) key.current.intensity = 2.6 * d.light;
    s.scene.environmentIntensity = 0.85 * d.light;
    const L = labels?.current; if (L) chambers.forEach((c, i) => {
      const el = L[i], p = parts.spots[c.id]; if (!el || !p) return;
      v.copy(p).applyMatrix4(g.matrixWorld).project(camera);
      el.style.translate = `${((v.x + 1) / 2) * size.width}px ${((1 - v.y) / 2) * size.height}px`;
    });
  });
  return (
    <>
      <directionalLight ref={key} position={[-2.5, 3, 4]} intensity={2.6} color="#fff3e8" />
      <directionalLight position={[3, 0.5, -2.5]} intensity={2.2} color="#bfeee4" />
      <group ref={all}>
        {parts.back.map(draw)}
        <group ref={door}><group position={[-HINGE.x, 0, -HINGE.z]}>{parts.front.map(draw)}</group></group>
      </group>
    </>
  );
}

export default function Heart({ drive, labels, active = true, still = false, fallback, className = "absolute inset-0", onReady }: { drive: RefObject<Drive>; labels?: RefObject<(HTMLElement | null)[]>; active?: boolean; still?: boolean; fallback?: React.ReactNode; className?: string; onReady?: () => void }) {
  return (
    <Stage className={className} active={active} fallback={fallback} onReady={onReady} flat={false} camera={{ fov: 24, position: [0, 0, 7] }}>
      <Studio strength={0.9} />
      <Muscle drive={drive} labels={labels} still={still} />
    </Stage>
  );
}
