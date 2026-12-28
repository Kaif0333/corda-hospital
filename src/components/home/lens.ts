// Draws the photographed man with a lens that looks through him: muscle at the rim, then organs, then bone.
// The layers were rendered from a scanned body in the same pose and frame as the photograph, so they line up.
export const CROP = { x: 0.48, w: 0.39 }; // the part of the frame the layers cover
export type View = {
  w: number; h: number; /** the photograph's place on the screen, in CSS pixels */ frame: [number, number, number, number];
  zoom: number; focus: [number, number]; lens: [x: number, y: number, r: number];
  /** how far the lens reaches: (unused), organs, bone */ depth: [number, number, number];
  tilt: [number, number]; dark: number; /** how far the room falls away as the lens grows */ hush: number; time: number;
};

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
// Past the edge of the photograph its last pixels are repeated. The camera on a computer moves further than that, so there the plain wall carries on as a mirror image.
const REPEAT = "clamp(q, .001, .999)", MIRROR = "vec2(1. - abs(1. - max(q.x, .001)), clamp(q.y, .001, .999))";
const FRAG = (wall: string) => `#version 300 es
precision highp float;
uniform vec2 uRes, uFocus, uTilt; uniform vec4 uFrame; uniform vec3 uLens, uDepth; uniform float uZoom, uDark, uHush, uTime, uDpr;
uniform sampler2D uMan, uMus, uOrg, uBon, uMask;
out vec4 o;
vec4 layer(sampler2D t, vec2 uv){ vec2 c = vec2((uv.x - ${CROP.x}) / ${CROP.w}, uv.y); if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return vec4(0.); return texture(t, c); }
void over(inout vec3 c, vec4 l, float k){ l *= k; c = c * (1. - l.a) + l.rgb; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 uv = uFocus + ((p - uFrame.xy) / uFrame.zw - uFocus) / uZoom;
  // He breathes: the chest swells a little, and everything inside it goes along.
  vec2 dc = (uv - vec2(.6655, .5)) * vec2(1.7778, 1.);
  uv -= (uv - vec2(.6655, .56)) * exp(-dot(dc, dc) * 13.) * (.5 + .5 * sin(uTime * 1.3)) * .017;
  float near = layer(uMask, uv).g;
  vec2 q = uv + uTilt * (.25 + near);          // he stands in front of the wall
  vec2 deep = uv + uTilt * (.25 + near * .45); // and his organs sit behind his skin
  vec3 man = texture(uMan, ${wall}).rgb;
  float body = smoothstep(.4, .72, layer(uMask, q).r);

  vec2 off = p - uLens.xy; float r = max(uLens.z, 1.), d = length(off) / r;
  float a = 1. - smoothstep(.93, 1., d), b = 1. - smoothstep(.66, .76, d), c = 1. - smoothstep(.40, .52, d);
  // Glass bends the picture near its edge.
  vec2 bend = off / r * pow(min(d, 1.2), 5.) * .012 * min(1., 170. / r);
  deep -= bend;
  vec3 dim = man * vec3(.08, .15, .145) + vec3(.008, .028, .027);
  vec3 bones = dim; over(bones, layer(uBon, deep), 1.);
  vec3 organs = bones; over(organs, layer(uOrg, deep), 1.);
  // Between the muscles lies pale connective tissue, shaped by the light on his body.
  float lit = dot(man, vec3(.333));
  vec3 fascia = mix(vec3(.30, .085, .07), vec3(.80, .56, .48), smoothstep(.05, .62, lit)) * (.35 + lit);
  vec4 mus = layer(uMus, deep); vec3 muscle = fascia; over(muscle, mus, 1.);
  muscle = mix(fascia, muscle, smoothstep(.02, .13, mus.r));
  // Each layer is cut a little smaller than the one above it, and falls into shadow at its edge.
  vec3 col = muscle * (.55 + .45 * smoothstep(1., .84, d));
  col = mix(col, organs * (.5 + .5 * smoothstep(.76, .58, d)), b * uDepth.y);
  col = mix(col, bones * (.5 + .5 * smoothstep(.52, .36, d)), c * uDepth.z);
  float inside = a * body;
  vec3 res = mix(man * mix(vec3(1.), vec3(.13, .2, .19), uHush * a), col, inside);
  // A thin line of light where the lens meets skin.
  float line = exp(-pow((d - .965) * r / 1.7, 2.)) + .5 * exp(-pow((d - .71) * r / 1.5, 2.)) * uDepth.y + .5 * exp(-pow((d - .46) * r / 1.5, 2.)) * uDepth.z;
  res += vec3(.78, 1., .94) * line * body * .34;
  res = mix(res, vec3(.0095, .031, .029), uDark);
  // Nothing below the photograph on tall screens.
  float foot = smoothstep(uFrame.y + uFrame.w, uFrame.y + uFrame.w * .86, p.y);
  o = vec4(mix(vec3(.0195, .09, .086), res, mix(foot, 1., step(1.3, uZoom))), 1.);
}`;

export function createLens(canvas: HTMLCanvasElement, sources: { man: HTMLImageElement; mus: HTMLImageElement; org: HTMLImageElement; bon: HTMLImageElement; mask: HTMLImageElement }, mirror = false) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG(mirror ? MIRROR : REPEAT))); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, "p")); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = (n: string) => gl.getUniformLocation(prog, n);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  (["man", "mus", "org", "bon", "mask"] as const).forEach((k, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sources[k]);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(at({ man: "uMan", mus: "uMus", org: "uOrg", bon: "uBon", mask: "uMask" }[k]), i);
  });
  const u = Object.fromEntries(["uRes", "uFocus", "uTilt", "uFrame", "uLens", "uDepth", "uZoom", "uDark", "uHush", "uTime", "uDpr"].map((n) => [n, at(n)]));
  let sharp = Math.min(devicePixelRatio, 1.75);
  return {
    draw(v: View) {
      const W = Math.round(v.w * sharp), H = Math.round(v.h * sharp);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, sharp); gl.uniform4f(u.uFrame, ...v.frame); gl.uniform1f(u.uZoom, v.zoom); gl.uniform2f(u.uFocus, ...v.focus);
      gl.uniform3f(u.uLens, ...v.lens); gl.uniform3f(u.uDepth, ...v.depth); gl.uniform2f(u.uTilt, ...v.tilt); gl.uniform1f(u.uDark, v.dark); gl.uniform1f(u.uHush, v.hush); gl.uniform1f(u.uTime, v.time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** Drop some sharpness when the device cannot keep up. */
    softer() { if (sharp > 0.8) sharp = Math.max(0.75, sharp - 0.25); },
    destroy() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
