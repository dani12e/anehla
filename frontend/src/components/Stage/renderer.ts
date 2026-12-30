import { OPENING, ROTORS } from './formations'
import type { Formation } from './formations'
import { POINT_SIZE } from './shape'

/**
 * Draws the forms as smooth solids made of separate pieces, which can glide,
 * drop or grow into place. All movement happens on the graphics card.
 * Plain WebGL2, no libraries.
 */

export const EYE = 1700
export const MAX_WORDS = 16

const SHARED = `#version 300 es
precision highp float; precision highp int;
uniform vec2 view; uniform float ratio; uniform float time;
uniform vec4 pointer; // x, y, force, reach
uniform vec2 rotors[4];
uniform float open; // how far apart the parts of the logo are
uniform vec3 middle; // the form's centre on the page, and its size
uniform vec2 eye; // the point on the page the viewer is straight in front of

float ease(float v) { v = clamp(v, 0.0, 1.0); return v * v * (3.0 - 2.0 * v); }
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
vec4 onScreen(vec3 p) {
  float w = (${EYE}.0 - p.z) / ${EYE}.0;
  vec2 at = p.xy - eye + (eye - view * 0.5) * w;
  return vec4(vec2(at.x, -at.y) / (view * 0.5), clamp(-p.z / 2400.0, -0.99, 0.99) * w, w);
}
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
  vec3 toEye = normalize(vec3(eye, ${EYE}.0) - world);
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

/** How the pieces of a form come and go. */
export const WHOLE = 0
export const GLIDE = 1
export const DROP = 2
export const GROW = 3
export const LOOSE = 4

const SOLID_VERTEX = `${SHARED}
layout(location=0) in vec4 spot; layout(location=1) in vec4 normal; layout(location=2) in vec4 look;
layout(location=3) in vec4 piece; // the middle of its piece, and that piece's turn
uniform mat3 turn; uniform vec4 origin; uniform vec4 goal;
uniform int style; uniform float clock; uniform bool isLeaving;
uniform vec3 pace; // when the first piece starts, how much later the last one does, how long each takes
uniform vec4 cloud; // where loose pieces gather: x, y, size, and how much they tumble
uniform vec4 words[${MAX_WORDS}]; uniform int wordCount;
out vec3 vNormal; out vec4 vLook; out vec3 vWorld; out float vFlow;

float awayFromWords(vec2 screen, float far) {
  float clear = 1.0;
  for (int i = 0; i < wordCount; i++) {
    vec2 gap = max(max(words[i].xy - screen, screen - words[i].zw), 0.0);
    clear = min(clear, smoothstep(6.0, far, length(gap)));
  }
  return clear;
}
mat3 around(vec3 a, float angle) {
  float c = cos(angle); float s = sin(angle); float t = 1.0 - c;
  return mat3(t*a.x*a.x+c, t*a.x*a.y+s*a.z, t*a.x*a.z-s*a.y, t*a.x*a.y-s*a.z, t*a.y*a.y+c, t*a.y*a.z+s*a.x, t*a.x*a.z+s*a.y, t*a.y*a.z-s*a.x, t*a.z*a.z+c);
}
void main() {
  float id = piece.w;
  vec3 centre = origin.xyz + turn * piece.xyz * origin.w;
  mat3 tumble = mat3(1.0);
  float size = 1.0;
  if (style > 0) {
    vec3 chance = fract(sin(vec3(id * 91.7, id * 57.3 + 1.0, id * 33.1 + 2.0) + piece.x * 3.0) * 437.58);
    vec3 axis = normalize(chance - 0.5 + vec3(0.01, 0.02, 0.0));
    float went = clamp((clock - pace.x - id * pace.y) / pace.z, 0.0, 1.0);
    float loose = 0.0;
    if (style == ${GLIDE}) {
      float away = isLeaving ? ease(went) : 1.0 - ease(went);
      centre = mix(centre, vec3(cloud.xy, 0.0) + (chance - 0.5) * vec3(1.0, 0.7, 0.5) * cloud.z, away);
      size = 1.0 - smoothstep(0.45, 1.0, away);
      tumble = around(axis, away * (2.0 + chance.x * 2.5) * cloud.w);
      loose = clamp(away * 5.0, 0.0, 1.0);
    } else if (style == ${DROP}) {
      centre.y -= (1.0 - went * went) * 0.075 * origin.w;
      size = smoothstep(0.0, 0.3, went);
      tumble = around(axis, (1.0 - went) * 0.9);
    } else if (style == ${GROW}) {
      size = ease(went);
    } else {
      float gather = ease((clock - 0.55 - id * 0.1) / 0.35);
      centre = vec3(cloud.xy, 0.0) + piece.xyz * vec3(1.0, 1.0, 1.4) * cloud.z * (0.75 + 0.25 * ease(clock * 2.0));
      centre.y += sin(time * 0.9 + id * 20.0) * 0.012 * cloud.z;
      centre = mix(centre, goal.xyz, gather * 0.75);
      size = ease((clock - 0.1 - id * 0.14) / 0.22) * (1.0 - gather);
      tumble = around(axis, (id - 0.5) * (time * 0.7 + clock * 5.0));
      loose = 1.0;
    }
    vec2 screen = eye + (centre.xy - eye) * ${EYE}.0 / (${EYE}.0 - centre.z);
    size *= mix(1.0, awayFromWords(screen, 0.13 * cloud.z), loose);
  }
  // Pieces rise a little to meet the cursor.
  vec2 gap = centre.xy - pointer.xy;
  centre.z += pointer.z * exp(-dot(gap, gap) / (pointer.w * pointer.w)) * pointer.w * 0.5;

  vec3 p = centre + tumble * (turn * (moving(spot.xyz, normal.w) - piece.xyz)) * origin.w * size;
  vNormal = tumble * turn * normal.xyz; vLook = look; vWorld = p; vFlow = spot.w;
  gl_Position = onScreen(p);
}`

const SOLID_FRAGMENT = `${SHARED}${STUDIO}
in vec3 vNormal; in vec4 vLook; in vec3 vWorld; in float vFlow;
out vec4 colour;
void main() {
  float pulse = smoothstep(0.11, 0.0, abs(mod(time * 0.42, 1.25) - vFlow));
  vec3 lit = shade(normalize(vNormal), vWorld, vLook);
  colour = vec4(mix(lit, vec3(1.0, 0.76, 0.28), pulse), 1.0);
}`

// Starlight: still, faint points around the constellation.
const GLOW_VERTEX = `${SHARED}
layout(location=0) in vec4 spot;
uniform mat3 turn; uniform vec4 origin;
out float vGold;
void main() {
  vec3 p = origin.xyz + turn * spot.xyz * origin.w;
  vGold = spot.w;
  gl_Position = onScreen(p);
  gl_PointSize = 1.3 * ratio;
}`
const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in float vGold; uniform float strength;
out vec4 colour;
void main() {
  if (length(gl_PointCoord - 0.5) > 0.5) discard;
  colour = vec4(mix(vec3(0.82, 0.84, 0.83), vec3(0.85, 0.64, 0.26), vGold), strength);
}`

// The shadow: the form is flattened onto the floor in a small picture, which is
// then laid down with a wide, soft blur.
const REACH = 0.85
const MASK_VERTEX = `${SHARED}
layout(location=0) in vec4 spot; layout(location=1) in vec4 normal;
uniform float ground;
void main() {
  vec3 q = moving(spot.xyz, normal.w);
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
  vec2 spot = p.xy - eye + (eye - view * 0.5) * w;
  gl_Position = vec4(vec2(spot.x, -spot.y) / (view * 0.5), 0.0, w);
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
  /** Towards the viewer, in pixels. */
  z?: number
  scale: number
  /** Rotation, row by row. */
  m: number[]
}

/** One form to draw, and how far its pieces are on their way. */
export interface Act {
  index: number
  pose: Pose
  style: number
  /** From 0 to 1. */
  clock: number
  pace?: [number, number, number]
  isLeaving?: boolean
  cloud?: [number, number, number, number]
  goal?: Pose
  /** The point the viewer is straight in front of. The middle of the canvas if left out. */
  eye?: [number, number]
  /** How strong its shadow is, from 0 to 1. */
  shadow?: { ground: number; strength: number; blur: number }
}

export interface Frame {
  acts: Act[]
  time: number
  open: number
  pointer: [number, number, number, number]
  words: Float32Array
  wordCount: number
}

type Uniforms = (name: string) => WebGLUniformLocation | null

export function createRenderer(canvas: HTMLCanvasElement) {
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
  const glow = compile(GLOW_VERTEX, GLOW_FRAGMENT)
  const mask = compile(MASK_VERTEX, MASK_FRAGMENT)
  const floor = compile(FLOOR_VERTEX, FLOOR_FRAGMENT)
  if (!solid || !glow || !mask || !floor) return null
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

  interface Loaded { mesh: WebGLBuffer; pieces: WebGLBuffer; glow: WebGLBuffer; corners: number; points: number }
  const forms: Loaded[] = []
  const layouts = [gl.createVertexArray(), gl.createVertexArray(), gl.createVertexArray()]
  const attach = (buffer: WebGLBuffer, first: number, lanes: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (let i = 0; i < lanes; i++) {
      gl.enableVertexAttribArray(first + i)
      gl.vertexAttribPointer(first + i, 4, gl.FLOAT, false, lanes * 16, i * 16)
    }
  }
  let size = [1, 1, 1]
  const begin = ({ program, at }: NonNullable<typeof solid>, frame: Frame) => {
    gl.useProgram(program)
    gl.uniform2f(at('view'), size[0], size[1])
    gl.uniform1f(at('ratio'), size[2])
    gl.uniform2fv(at('rotors'), ROTORS)
    gl.uniform1f(at('time'), frame.time)
    gl.uniform4fv(at('pointer'), frame.pointer)
    gl.uniform1f(at('open'), frame.open)
  }
  const setPose = (at: Uniforms, pose: Pose, [x, y]: [number, number] = [size[0] / 2, size[1] / 2]) => {
    gl.uniform2f(at('eye'), x, y)
    gl.uniformMatrix3fv(at('turn'), true, pose.m)
    gl.uniform4f(at('origin'), pose.x, pose.y, pose.z ?? 0, pose.scale)
    gl.uniform3f(at('middle'), pose.x, pose.y, pose.scale)
  }

  const castShadow = (frame: Frame, { index, pose, shadow, eye }: Act) => {
    if (!shadow || shadow.strength <= 0) return
    gl.disable(gl.DEPTH_TEST)
    begin(mask, frame)
    gl.uniform1f(mask.at('ground'), shadow.ground)
    gl.bindFramebuffer(gl.FRAMEBUFFER, maskFrame)
    gl.viewport(0, 0, MASK_SIZE, MASK_SIZE)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindVertexArray(layouts[1])
    attach(forms[index].mesh, 0, 3)
    gl.drawArrays(gl.TRIANGLES, 0, forms[index].corners)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.generateMipmap(gl.TEXTURE_2D)

    begin(floor, frame)
    setPose(floor.at, pose, eye)
    gl.uniform1f(floor.at('ground'), shadow.ground)
    gl.uniform1f(floor.at('strength'), shadow.strength * 0.34)
    gl.uniform1f(floor.at('blur'), shadow.blur)
    gl.bindVertexArray(layouts[2])
    gl.enable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.disable(gl.BLEND)
  }

  return {
    load(index: number, formation: Formation) {
      const form = (forms[index] ??= { mesh: gl.createBuffer()!, pieces: gl.createBuffer()!, glow: gl.createBuffer()!, corners: 0, points: 0 })
      form.corners = formation.mesh.length / POINT_SIZE
      form.points = (formation.glow?.length ?? 0) / 4
      for (const name of ['mesh', 'pieces', 'glow'] as const) {
        const data = formation[name]
        if (!data) continue
        gl.bindBuffer(gl.ARRAY_BUFFER, form[name])
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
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
      for (const act of frame.acts) castShadow(frame, act)

      gl.enable(gl.DEPTH_TEST)
      begin(solid, frame)
      const { at } = solid
      gl.uniform1i(at('wordCount'), frame.wordCount)
      if (frame.wordCount) gl.uniform4fv(at('words'), frame.words)
      gl.bindVertexArray(layouts[1])
      for (const { index, pose, style, clock, pace = [0, 0.5, 0.5], isLeaving = false, cloud = [pose.x, pose.y, pose.scale, 1], goal = pose, eye } of frame.acts) {
        attach(forms[index].mesh, 0, 3)
        attach(forms[index].pieces, 3, 1)
        setPose(at, pose, eye)
        gl.uniform4f(at('goal'), goal.x, goal.y, 0, goal.scale)
        gl.uniform1i(at('style'), style)
        gl.uniform1f(at('clock'), clock)
        gl.uniform3fv(at('pace'), pace)
        gl.uniform1i(at('isLeaving'), Number(isLeaving))
        gl.uniform4fv(at('cloud'), cloud)
        gl.drawArrays(gl.TRIANGLES, 0, forms[index].corners)
      }

      for (const { index, pose, style, clock, eye } of frame.acts) {
        if (!forms[index].points) continue
        begin(glow, frame)
        gl.enable(gl.BLEND)
        gl.bindVertexArray(layouts[0])
        attach(forms[index].glow, 0, 1)
        setPose(glow.at, pose, eye)
        gl.uniform1f(glow.at('strength'), style === WHOLE ? 1 : Math.max(0, clock * 2 - 1))
        gl.drawArrays(gl.POINTS, 0, forms[index].points)
        gl.disable(gl.BLEND)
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
