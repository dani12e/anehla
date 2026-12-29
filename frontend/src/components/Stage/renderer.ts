import { OPENING, ROTORS } from './formations'
import type { Formation } from './formations'
import { POINT_SIZE } from './shape'

/**
 * Draws each form twice: as a smooth solid, and as the fine grains it turns
 * into on its way to the next form. A shared pattern decides where the solid
 * gives way, so that grains leave from exactly the places that dissolve.
 * On one stretch the forms come apart into solid pieces instead: the solar grid
 * lets go, loose components drift past, and the drone is put together.
 * All movement happens on the graphics card. Plain WebGL2, no libraries.
 */

export const EYE = 1700
export const MAX_WORDS = 16

const SHARED = `#version 300 es
precision highp float; precision highp int;
uniform vec2 view; uniform float ratio; uniform float time; uniform float travel; uniform float intro;
uniform vec4 pointer; // x, y, force, reach
uniform vec2 rotors[4];
uniform float open; // how far apart the parts of the logo are
uniform vec3 middle; // the form's centre on the page, and its size
uniform vec4 words[${MAX_WORDS}]; uniform int wordCount;

float awayFromWords(vec2 screen, float near, float far) {
  float clear = 1.0;
  for (int i = 0; i < wordCount; i++) {
    vec2 gap = max(max(words[i].xy - screen, screen - words[i].zw), 0.0);
    clear = min(clear, smoothstep(near, far, length(gap)));
  }
  return clear;
}
vec3 moving(vec3 q, float kind) {
  if (kind > 6.5) q.y += (kind < 7.5 ? -open : open) * ${OPENING.toFixed(5)};
  if (kind > 0.5 && kind < 4.5) {
    vec2 c = rotors[int(kind + 0.5) - 1];
    float a = time * (mod(kind, 2.0) < 0.5 ? 9.0 : -9.0);
    vec2 d = q.xz - c;
    q.xz = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  }
  return q;
}
vec3 place(vec3 q, float kind, mat3 turn, vec4 origin) { return origin.xyz + turn * moving(q, kind) * origin.w; }
// Which places go first: soft patches across the form, between 0 and 1.
float turnOf(vec3 q) {
  return clamp(0.5 + 0.27 * (sin(q.x * 9.0 + q.y * 7.0) + sin(q.y * 11.0 - q.z * 13.0 + q.x * 4.0 + 2.0)), 0.0, 1.0);
}
float leaving(float order) { return travel * 1.5 - order * 0.5; }
float arriving(vec3 q, float order) { return (intro - 0.12 - clamp(0.5 - q.y * 1.1, 0.0, 1.0) * 0.36 - order * 0.12) / 0.4; }
float touchAt(vec2 p) { return pointer.z * pow(max(1.0 - length(p - pointer.xy) / pointer.w, 0.0), 1.6); }
`

const STUDIO = `
// A photo studio: a large soft light above left, a strip light right, a dim floor.
float studio(vec3 r) {
  float light = mix(0.45, 1.0, smoothstep(-0.7, 0.8, -r.y));
  light += 1.05 * smoothstep(0.55, 0.98, dot(r, normalize(vec3(-0.5, -0.62, 0.6))));
  light += 0.6 * smoothstep(0.78, 0.97, dot(r, normalize(vec3(0.86, -0.12, 0.5))));
  light -= 0.2 * smoothstep(0.4, 0.0, abs(r.y - 0.12));
  return light;
}
vec3 shade(vec3 n, vec3 world, vec4 look) {
  vec3 toEye = normalize(vec3(view * 0.5, ${EYE}.0) - world);
  if (dot(n, toEye) < 0.0) n = -n;
  // The lights are close, so their reflections glide across flat faces too.
  float light = studio(normalize(reflect(-toEye, n) + vec3((world.xy - middle.xy) / middle.z * vec2(-0.4, 0.6), 0.0)));
  float soft = 0.7 + 0.38 * max(dot(n, normalize(vec3(-0.45, -0.7, 0.6))), 0.0) - 0.1 * n.y;
  float rim = pow(1.0 - max(dot(n, toEye), 0.0), 4.0);
  vec3 enamel = look.rgb * soft + vec3(light * light) * (0.045 + 0.3 * rim);
  vec3 metal = mix(look.rgb * min(0.34 + light * 0.72, 1.13), vec3(1.0, 0.95, 0.82), smoothstep(1.0, 2.2, light) * 0.62);
  return min(mix(enamel, metal, look.a), 1.0);
}
`

const SOLID_VERTEX = `${SHARED}
layout(location=0) in vec4 spot; layout(location=1) in vec4 normal; layout(location=2) in vec4 look;
layout(location=3) in vec4 piece; // the middle of its piece, and a number that tells pieces apart
uniform mat3 turn; uniform vec4 origin; uniform vec4 goal;
uniform int role; // 0 whole, 1 coming apart, 2 being put together, 3 loose components
out vec3 vNormal; out vec4 vLook; out vec3 vWorld; out vec3 vLocal; out float vFlow;
float ease(float v) { v = clamp(v, 0.0, 1.0); return v * v * (3.0 - 2.0 * v); }
mat3 around(vec3 a, float angle) {
  float c = cos(angle); float s = sin(angle); float t = 1.0 - c;
  return mat3(t*a.x*a.x+c, t*a.x*a.y+s*a.z, t*a.x*a.z-s*a.y, t*a.x*a.y-s*a.z, t*a.y*a.y+c, t*a.y*a.z+s*a.x, t*a.x*a.z+s*a.y, t*a.y*a.z-s*a.x, t*a.z*a.z+c);
}
void main() {
  vec3 p = place(spot.xyz, normal.w, turn, origin);
  vNormal = turn * normal.xyz;
  if (role > 0) {
    float id = piece.w;
    vec3 chance = fract(sin(vec3(id * 91.7, id * 57.3 + 1.0, id * 33.1 + 2.0)) * 437.58);
    vec3 axis = normalize(chance - 0.5 + vec3(0.01, 0.02, 0.0));
    vec3 cloud = vec3(middle.xy, 0.0) + (chance - 0.5) * vec3(1.0, 0.7, 0.5) * middle.z;
    vec3 centre = origin.xyz + turn * piece.xyz * origin.w;
    float size; float angle; float loose = 1.0;
    if (role == 3) {
      float gather = ease((travel - 0.55 - id * 0.1) / 0.35);
      centre = vec3(middle.xy, 0.0) + piece.xyz * vec3(1.0, 1.0, 1.4) * middle.z * (0.75 + 0.25 * ease(travel * 2.0));
      centre.y += sin(time * 0.9 + id * 20.0) * 0.012 * middle.z;
      centre = mix(centre, goal.xyz, gather * 0.75);
      size = ease((travel - 0.1 - id * 0.14) / 0.22) * (1.0 - gather);
      angle = (id - 0.5) * (time * 0.7 + travel * 5.0);
    } else {
      float away = role == 1 ? ease((travel - 0.02 - id * 0.2) / 0.42) : 1.0 - ease((travel - 0.4 - id * 0.18) / 0.4);
      centre = mix(centre, cloud, away);
      size = 1.0 - smoothstep(0.45, 1.0, away);
      angle = away * (2.0 + chance.x * 2.5);
      loose = clamp(away * 5.0, 0.0, 1.0);
    }
    vec2 screen = view * 0.5 + (centre.xy - view * 0.5) * ${EYE}.0 / (${EYE}.0 - centre.z);
    size *= mix(1.0, awayFromWords(screen, 6.0, 0.13 * middle.z), loose);
    mat3 tumble = around(axis, angle);
    p = centre + tumble * (turn * (moving(spot.xyz, normal.w) - piece.xyz)) * origin.w * size;
    vNormal = tumble * vNormal;
  }
  vLook = look; vWorld = p; vLocal = spot.xyz; vFlow = spot.w;
  float w = (${EYE}.0 - p.z) / ${EYE}.0;
  gl_Position = vec4(vec2(p.x - view.x * 0.5, view.y * 0.5 - p.y) / (view * 0.5), clamp(-p.z / 2400.0, -0.99, 0.99) * w, w);
}`

const SOLID_FRAGMENT = `${SHARED}${STUDIO}
in vec3 vNormal; in vec4 vLook; in vec3 vWorld; in vec3 vLocal; in float vFlow;
uniform bool isNext; uniform bool isWhole;
out vec4 colour;
void main() {
  float noise = fract(sin(dot(floor(gl_FragCoord.xy / max(ratio, 1.0)), vec2(12.9898, 78.233))) * 43758.5453);
  float order = turnOf(vLocal);
  float gone = leaving(order) + (noise - 0.5) * 0.05;
  if (isWhole && (isNext ? gone < 0.93 : gone > 0.03)) discard;
  if (intro < 1.0 && arriving(vLocal, order) + (noise - 0.5) * 0.08 < 0.93) discard;
  if (touchAt(vWorld.xy) > 0.05 + noise * 0.09) discard;
  float pulse = smoothstep(0.11, 0.0, abs(mod(time * 0.42, 1.25) - vFlow));
  vec3 lit = shade(normalize(vNormal), vWorld, vLook);
  colour = vec4(mix(lit, vec3(1.0, 0.76, 0.28), pulse), 1.0);
}`

const GRAIN_VERTEX = `${SHARED}
layout(location=0) in vec4 placeA;  layout(location=1) in vec4 normalA;  layout(location=2) in vec4 lookA;
layout(location=3) in vec4 placeB;  layout(location=4) in vec4 normalB;  layout(location=5) in vec4 lookB;
layout(location=6) in vec4 seed;
uniform mat3 turnA; uniform mat3 turnB; uniform vec4 originA; uniform vec4 originB; // xyz, scale
out vec3 vNormal; out vec4 vLook; out vec3 vWorld; out float vGlow;

// Neighbouring grains get similar pushes, so the cloud moves like silk.
vec3 current(vec3 p, float t) {
  vec3 q = p * 0.0042;
  vec3 a = vec3(sin(q.y * 1.7 + t) + cos(q.z * 1.3 - t * 0.7), sin(q.z * 1.5 - t * 0.8) + cos(q.x * 1.9 + t * 0.6), sin(q.x * 1.4 + t * 0.9) + cos(q.y * 1.6 - t));
  q = q * 2.3 + a * 0.8;
  return a + 0.5 * vec3(sin(q.y + t), sin(q.z - t), sin(q.x + t));
}
float ease(float v) { v = clamp(v, 0.0, 1.0); return v * v * v * (v * (v * 6.0 - 15.0) + 10.0); }

void main() {
  float orderA = turnOf(placeA.xyz);
  float along = leaving(mix(orderA, turnOf(placeB.xyz), travel));
  float t = ease(along);
  float air = sin(t * 3.14159);
  vec3 p = mix(place(placeA.xyz, normalA.w, turnA, originA), place(placeB.xyz, normalB.w, turnB, originB), t);
  float loose = air;
  bool isResting = along < 0.015 || along > 0.985;

  if (intro < 1.0) {
    float landing = arriving(placeA.xyz, orderA);
    float drift = 1.0 - ease(landing);
    vec3 start = vec3(view.x * (0.3 + seed.y * 0.8), view.y * (seed.z * 1.1 - 0.05), (seed.w - 0.6) * 800.0);
    start += current(start * 0.7, time * 0.5) * 95.0;
    p = mix(p, start, drift);
    loose = max(loose, drift);
    isResting = isResting && landing > 0.99;
  }
  vec3 flow = current(p * 0.8, time * 0.35);
  p += flow * loose * vec3(58.0, 50.0, 90.0) + (seed.yzw - 0.5) * loose * vec3(60.0, 60.0, 160.0);

  // The cursor parts the form. It closes again behind it.
  float touch = touchAt(p.xy);
  vec2 away = p.xy - pointer.xy;
  p.xy += (away / (length(away) + 6.0) + flow.xy * 0.4) * touch * pointer.w * (0.3 + seed.y * 0.75);
  p.z += touch * (seed.z * 1.6 - 0.3) * pointer.w;
  loose = max(loose, min(touch * 1.6, 1.0));
  if (touch > 0.03) isResting = false;

  float glow = mix(abs(normalA.w - 6.0) < 0.5 ? 1.0 : 0.0, abs(normalB.w - 6.0) < 0.5 ? 1.0 : 0.0, t);
  float depth = ${EYE}.0 / (${EYE}.0 - p.z);
  float grain = mix(mix(1.0, 2.2, seed.w * seed.w), 1.3, glow) * depth;
  if (isResting && glow < 0.5) grain = 0.0;
  if (loose > 0.03) {
    vec2 screen = view * 0.5 + (p.xy - view * 0.5) * depth;
    grain *= mix(1.0, awayFromWords(screen, 4.0, 46.0), min(loose * 6.0, 1.0));
  }
  grain *= clamp(intro * 8.0, 0.0, 1.0);

  vNormal = mix(turnA * normalA.xyz, turnB * normalB.xyz, t) + (seed.xyz - 0.5) * (0.1 + loose);
  vLook = mix(lookA, lookB, t); vWorld = p; vGlow = glow;
  float w = (${EYE}.0 - p.z) / ${EYE}.0;
  gl_Position = grain * ratio < 0.35 ? vec4(9.0, 9.0, 9.0, 1.0)
    : vec4(vec2(p.x - view.x * 0.5, view.y * 0.5 - p.y) / (view * 0.5), clamp(-p.z / 2400.0, -0.99, 0.99) * w, w);
  gl_PointSize = grain * ratio;
}`

const GRAIN_FRAGMENT = `${SHARED}${STUDIO}
in vec3 vNormal; in vec4 vLook; in vec3 vWorld; in float vGlow;
out vec4 colour;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  colour = vec4(mix(shade(normalize(vNormal), vWorld, vLook), vLook.rgb, vGlow), 1.0);
}`

// The shadow: the form is flattened onto the floor in a small picture, which is
// then laid down with a wide, soft blur.
const REACH = 0.85
const MASK_VERTEX = `${SHARED}
layout(location=0) in vec4 spot; layout(location=1) in vec4 normal;
uniform float ground;
void main() {
  vec3 q = place(spot.xyz, normal.w, mat3(1.0), vec4(0.0, 0.0, 0.0, 1.0));
  gl_Position = vec4((q.xz + (ground - q.y) * vec2(0.34, -0.4)) / ${REACH}, 0.0, 1.0);
}`
const MASK_FRAGMENT = `#version 300 es
precision mediump float;
out vec4 colour;
void main() { colour = vec4(1.0); }`

const FLOOR_VERTEX = `${SHARED}
uniform mat3 turn; uniform vec4 origin; uniform float ground;
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 p = origin.xyz + turn * vec3((at.x * 2.0 - 1.0) * ${REACH}, ground, (at.y * 2.0 - 1.0) * ${REACH}) * origin.w;
  float w = (${EYE}.0 - p.z) / ${EYE}.0;
  gl_Position = vec4(vec2(p.x - view.x * 0.5, view.y * 0.5 - p.y) / (view * 0.5), 0.0, w);
}`
const FLOOR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; uniform sampler2D mask; uniform float strength; uniform float blur;
out vec4 colour;
void main() {
  float sum = 0.0; float total = 0.0;
  for (int i = 0; i < 40; i++) {
    float r = sqrt((float(i) + 0.5) / 40.0);
    float a = float(i) * 2.39996;
    float weight = exp(-r * r * 2.5);
    sum += weight * textureLod(mask, at + vec2(cos(a), sin(a)) * r * blur, log2(blur * 512.0 / 4.5)).r;
    total += weight;
  }
  colour = vec4(0.0, 0.0, 0.0, strength * sum / total);
}`

export interface Pose {
  x: number
  y: number
  scale: number
  /** Rotation, row by row. */
  m: number[]
}

export interface Frame {
  from: number
  to: number
  poseA: Pose
  poseB: Pose
  time: number
  travel: number
  intro: number
  /** How far apart the parts of the logo are, from 0 to 1. */
  open: number
  /** The loose components to show on this stretch, if it comes apart in pieces. */
  between: number | null
  /** Where the cloud of loose pieces is on its way, from 0 to 1. */
  crossing: number
  pointer: [number, number, number, number]
  words: Float32Array
  wordCount: number
  shadow: { index: number; pose: Pose; ground: number; strength: number; blur: number } | null
}

type Uniforms = (name: string) => WebGLUniformLocation | null

export function createRenderer(canvas: HTMLCanvasElement, count: number) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null

  const compile = (vertex: string, fragment: string) => {
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
    const found = new Map<string, WebGLUniformLocation | null>()
    const at: Uniforms = (name) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name))
      return found.get(name)!
    }
    return { program, at }
  }
  const solid = compile(SOLID_VERTEX, SOLID_FRAGMENT)
  const loose = compile(GRAIN_VERTEX, GRAIN_FRAGMENT)
  const mask = compile(MASK_VERTEX, MASK_FRAGMENT)
  const floor = compile(FLOOR_VERTEX, FLOOR_FRAGMENT)
  if (!solid || !loose || !mask || !floor) return null
  const MASK_SIZE = 512
  const maskPicture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, maskPicture)
  gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, MASK_SIZE, MASK_SIZE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const maskFrame = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, maskFrame)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, maskPicture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const seeds = new Float32Array(count * 4)
  let seed = 7
  for (let i = 0; i < seeds.length; i++) seeds[i] = (seed = (seed * 16807) % 2147483647) / 2147483647
  const seedBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW)

  interface Loaded { mesh: WebGLBuffer; grains: WebGLBuffer; pieces: WebGLBuffer; corners: number }
  const forms: Loaded[] = []
  const layouts = [gl.createVertexArray(), gl.createVertexArray(), gl.createVertexArray()]
  const attach = (buffer: WebGLBuffer, first: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(first + i)
      gl.vertexAttribPointer(first + i, 4, gl.FLOAT, false, POINT_SIZE * 4, i * 16)
    }
  }
  let size = [1, 1, 1]
  const setPose = (at: Uniforms, suffix: string, pose: Pose) => {
    gl.uniformMatrix3fv(at(`turn${suffix}`), true, pose.m)
    gl.uniform4f(at(`origin${suffix}`), pose.x, pose.y, 0, pose.scale)
  }
  const begin = ({ program, at }: NonNullable<typeof solid>, frame: Frame) => {
    gl.useProgram(program)
    gl.uniform2f(at('view'), size[0], size[1])
    gl.uniform1f(at('ratio'), size[2])
    gl.uniform2fv(at('rotors'), ROTORS)
    gl.uniform1f(at('time'), frame.time)
    gl.uniform1f(at('travel'), frame.travel)
    gl.uniform1f(at('intro'), frame.intro)
    gl.uniform4fv(at('pointer'), frame.pointer)
    gl.uniform1f(at('open'), frame.open)
    gl.uniform1i(at('wordCount'), frame.wordCount)
    if (frame.wordCount) gl.uniform4fv(at('words'), frame.words)
    const { poseA: a, poseB: b, crossing: t } = frame
    gl.uniform3f(at('middle'), a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.scale + (b.scale - a.scale) * t)
  }

  const castShadow = (frame: Frame, { index, pose, ground, strength, blur }: NonNullable<Frame['shadow']>) => {
    gl.disable(gl.DEPTH_TEST)
    begin(mask, frame)
    gl.uniform1f(mask.at('ground'), ground)
    gl.bindFramebuffer(gl.FRAMEBUFFER, maskFrame)
    gl.viewport(0, 0, MASK_SIZE, MASK_SIZE)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindVertexArray(layouts[1])
    attach(forms[index].mesh, 0)
    gl.drawArrays(gl.TRIANGLES, 0, forms[index].corners)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.generateMipmap(gl.TEXTURE_2D)

    begin(floor, frame)
    setPose(floor.at, '', pose)
    gl.uniform1f(floor.at('ground'), ground)
    gl.uniform1f(floor.at('strength'), strength)
    gl.uniform1f(floor.at('blur'), blur)
    gl.bindVertexArray(layouts[2])
    gl.enable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.disable(gl.BLEND)
  }

  return {
    load(index: number, formation: Formation) {
      const form = (forms[index] ??= { mesh: gl.createBuffer()!, grains: gl.createBuffer()!, pieces: gl.createBuffer()!, corners: 0 })
      form.corners = formation.mesh.length / POINT_SIZE
      for (const name of ['mesh', 'grains', 'pieces'] as const) {
        gl.bindBuffer(gl.ARRAY_BUFFER, form[name])
        gl.bufferData(gl.ARRAY_BUFFER, formation[name], gl.STATIC_DRAW)
      }
    },
    resize(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
      size = [width, height, ratio]
    },
    draw(frame: Frame) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      if (frame.shadow) castShadow(frame, frame.shadow)

      begin(loose, frame)
      const { at } = loose
      gl.bindVertexArray(layouts[0])
      attach(forms[frame.from].grains, 0)
      attach(forms[frame.to].grains, 3)
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer)
      gl.enableVertexAttribArray(6)
      gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 0)
      setPose(at, 'A', frame.poseA)
      setPose(at, 'B', frame.poseB)
      // Pieces travel without dust: only the cursor may still raise some.
      if (frame.between !== null) gl.uniform1f(at('travel'), Math.round(frame.travel))
      gl.enable(gl.DEPTH_TEST)
      gl.drawArrays(gl.POINTS, 0, count)

      begin(solid, frame)
      gl.bindVertexArray(layouts[1])
      const show = (index: number, pose: Pose, isNext: boolean, role: number) => {
        attach(forms[index].mesh, 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, forms[index].pieces)
        gl.enableVertexAttribArray(3)
        gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0)
        setPose(solid.at, '', pose)
        gl.uniform4f(solid.at('goal'), frame.poseB.x, frame.poseB.y, 0, frame.poseB.scale)
        gl.uniform1i(solid.at('isNext'), Number(isNext))
        gl.uniform1i(solid.at('isWhole'), Number(role === 0))
        gl.uniform1i(solid.at('role'), role)
        gl.drawArrays(gl.TRIANGLES, 0, forms[index].corners)
      }
      const { from, to, poseA, poseB, travel, between } = frame
      if (between === null) {
        if (travel <= 0.4) show(from, poseA, false, 0)
        if (travel >= 0.6) show(to, poseB, true, 0)
      } else {
        if (travel < 0.65) show(from, poseA, false, 1)
        if (travel > 0.4) show(to, poseB, true, 2)
        const flat = { x: 0, y: 0, scale: poseA.scale + (poseB.scale - poseA.scale) * travel, m: [1, 0, 0, 0, 1, 0, 0, 0, 1] }
        if (travel > 0.1) show(between, flat, false, 3)
      }
    },
    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
