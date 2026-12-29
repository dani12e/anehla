import { PARTS } from '../Mark/parts'
import { STARS, STAR_LINES } from '../../pages/HomePage/stars'
import { finish, GLOW, outlineOf, Shape, unit } from './shape'
import type { Finish, Vec } from './shape'

/**
 * The five forms on the homepage.
 * Space: x right, y down, z towards the viewer, with the slot's width equal to 1.
 */
export interface Formation {
  /** The solid surface, as triangles. */
  mesh: Float32Array
  /** The same surface as loose grains, for the journey between forms. */
  grains: Float32Array
  yaw: number
  pitch: number
  /** How much it sways and follows the cursor. */
  sway: number
  hover?: number
  /** Height of the floor that catches the shadow, if there is one. */
  floor?: number
}
type Look = Omit<Formation, 'mesh' | 'grains'>

/** Centres of the drone's rotors, as x and z. */
export const ROTORS = [-0.27, -0.24, 0.27, -0.24, -0.27, 0.24, 0.27, 0.24]

const TEAL = finish('#0E5C4F', 0.25)
const TEAL_LINE = finish('#6FAEA2', 0.5)
const GOLD = finish('#D9A441', 1)
const BRONZE = finish('#97702F', 1)
const INK = finish('#2A2F2C', 0.5)
const PALE = finish('#E9ECEA', 0.1)
const SILVER = finish('#C9CDCB', 0.85)
const WHITE = finish('#FFFFFF', 0.1)

const done = (shape: Shape, count: number, look: Look): Formation => ({
  mesh: new Float32Array(shape.vertices),
  grains: shape.grains(count),
  ...look,
})

/** The logo, cut from solid gold, enamel and bronze. */
export function letterA(count: number): Formation {
  const size = 1090
  const shape = new Shape()
  const looks = { base: BRONZE, middle: TEAL, apex: GOLD }
  for (const name of ['base', 'middle', 'apex'] as const)
    for (const path of PARTS[name]) {
      const outline = outlineOf(path).map(([x, y]): [number, number] => [(x - 2082) / size, (y - 984) / size])
      shape.extrude(outline, 175 / size, 13 / size, looks[name])
    }
  return done(shape, count, { yaw: -0.5, pitch: 0.1, sway: 1, floor: 506 / size })
}

/** The savings plan as a ribbon. `heightAt` gives 0 (top) to 1 (bottom). */
export function plan(count: number, aspect: number, heightAt: (x: number) => number): Formation {
  const shape = new Shape()
  const depth = 0.12
  const y = (x: number) => (heightAt(Math.max(0, Math.min(1, x))) - 0.5) * aspect
  const tint = (x: number): Finish => {
    const t = Math.max(0, Math.min(1, (x - 0.24) / 0.02))
    return { colour: WHITE.colour.map((v, i) => v + (GOLD.colour[i] - v) * t) as Vec, metal: 0.1 + t * 0.9 }
  }
  // A band with softly rounded front and back edges.
  const thick = 0.0045
  const profile: [number, number, number, number][] = []
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; profile.push([depth / 2 + Math.sin(a) * thick, -Math.cos(a) * thick, Math.sin(a), -Math.cos(a)]) }
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; profile.push([-depth / 2 + Math.sin(a) * thick, -Math.cos(a) * thick, Math.sin(a), -Math.cos(a)]) }
  profile.push(profile[0])
  shape.patch(profile.length - 1, 220, (u, x) => {
    const [z, up, nz, ny] = profile[Math.round(u * (profile.length - 1))]
    const slope = (y(x + 0.012) - y(x - 0.012)) / 0.024
    return { p: [x - 0.5, y(x) + up, z], n: unit([-slope * ny, ny, nz]), finish: tint(x) }
  })
  // Fine light falling from the front edge.
  shape.loose.push({
    share: 0.3,
    at: (random) => {
      const x = Math.floor(random() * 200 + 0.5) / 200
      const top = y(x) + thick
      return { p: [x - 0.5, top + (aspect / 2 - top) * random() ** 1.7, depth / 2], n: [0, 0, 1], kind: GLOW, finish: tint(x) }
    },
  })
  return done(shape, count, { yaw: 0, pitch: 0.34, sway: 0.12 })
}

export function solarGrid(count: number): Formation {
  const floor = 0.2
  const s = new Shape()
  const [rise, run] = [Math.sin(0.6) * 0.085, Math.cos(0.6) * 0.085]
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -0.4 + i * 0.137
      const z = -0.17 + j * 0.24
      const y = floor - 0.085
      const at = (u: number, v: number, lift = 0): Vec => [x + u * 0.061, y + v * rise - lift * 0.825, z + v * run + lift * 0.565]
      s.sheet(at(-1, -1), at(1, -1), at(-1, 1), TEAL)
      s.sheet(at(-1, -1, -0.004), at(1, -1, -0.004), at(-1, 1, -0.004), SILVER)
      for (const u of [-0.5, 0, 0.5]) s.tube(at(u, -1, 0.0003), at(u, 1, 0.0003), 0.0007, 0.0007, TEAL_LINE)
      for (const v of [-0.67, -0.33, 0, 0.33, 0.67]) s.tube(at(-1, v, 0.0003), at(1, v, 0.0003), 0.0007, 0.0007, TEAL_LINE)
      const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      corners.forEach(([u, v], k) => {
        const [p, q] = corners[(k + 1) % 4]
        s.tube(at(u, v), at(p, q), 0.0032, 0.0032, SILVER)
        s.ellipsoid(at(u, v), [0.0032, 0.0032, 0.0032], SILVER, 10)
      })
      s.column([x, floor, z], 0.005, 0.082, INK)
      s.column([x, floor, z], 0.018, 0.005, INK)
    }
  // Shared battery, charged part of the way.
  const [bx, r] = [0.07, 0.058]
  s.tube([bx, floor, 0], [bx, floor - 0.105, 0], r * 0.985, r * 0.985, GOLD)
  s.column([bx, floor - 0.105, 0], r * 0.985, 0.066, PALE)
  for (const y of [0.004, 0.106, 0.158]) s.ring([bx, floor - y, 0], r, 0.004, SILVER)
  s.column([bx, floor - 0.168, 0], 0.022, 0.018, INK)
  // Three homes with gabled roofs.
  for (const [x, z] of [[0.3, -0.24], [0.43, 0], [0.3, 0.24]]) {
    const [w, h, d] = [0.1, 0.078, 0.11]
    s.box([x, floor - h / 2, z], w, h, d, 0.0025, PALE)
    s.box([x - w / 2, floor - 0.025, z], 0.006, 0.05, 0.028, 0.002, TEAL)
    s.box([x + 0.018, floor - 0.044, z + d / 2], 0.03, 0.026, 0.005, 0.002, TEAL)
    const [top, eave, over] = [floor - h - 0.05, floor - h + 0.006, d / 2 + 0.013]
    for (const side of [-1, 1]) {
      s.extrudeRoof(x, w / 2 + 0.012, eave, top, z, side * over, BRONZE)
      const wall = (dy: number, dz: number) => ({ p: [x + side * (w / 2 - 0.0005), floor - h + dy, z + dz] as Vec, n: [side, 0, 0] as Vec, finish: PALE })
      s.triangle(wall(0.003, -d / 2), wall(0.003, d / 2), wall(-0.047, 0))
    }
  }
  const y = floor - 0.004
  const t = 0.0034
  const wires: [Vec, Vec, [number, number]][] = [
    [[-0.4, y, -0.05], [0.012, y, -0.05], [0, 0.5]],
    [[0.128, y, 0], [0.376, y, 0], [0.55, 1]],
    [[0.18, y, 0], [0.18, y, -0.24], [0.65, 0.85]],
    [[0.18, y, -0.24], [0.25, y, -0.24], [0.85, 1]],
    [[0.18, y, 0], [0.18, y, 0.24], [0.65, 0.85]],
    [[0.18, y, 0.24], [0.25, y, 0.24], [0.85, 1]],
  ]
  for (const [a, b, flow] of wires) s.tube(a, b, t, t, INK, flow)
  for (const z of [-0.24, 0, 0.24]) s.ellipsoid([0.18, y, z], [t * 1.6, t * 1.6, t * 1.6], INK, 14)
  return done(s, count, { yaw: 0.5, pitch: 0.55, sway: 0.5, floor })
}

export function drone(count: number): Formation {
  const s = new Shape()
  s.ellipsoid([0, -0.028, 0], [0.108, 0.038, 0.15], TEAL, 56)
  s.ellipsoid([0, -0.05, -0.012], [0.058, 0.024, 0.088], INK, 44)
  s.ellipsoid([0, -0.018, 0.137], [0.021, 0.017, 0.018], INK, 24)
  s.ellipsoid([0, -0.018, 0.149], [0.0085, 0.0085, 0.008], SILVER, 18)
  s.box([0, 0.07, 0], 0.13, 0.095, 0.13, 0.009, GOLD)
  s.box([0, 0.07, 0], 0.02, 0.0965, 0.1315, 0.009, BRONZE)
  s.column([0, 0.028, 0], 0.034, 0.03, INK)
  for (let i = 0; i < 4; i++) {
    const [cx, cz] = [ROTORS[i * 2], ROTORS[i * 2 + 1]]
    const [sx, sz] = [Math.sign(cx), Math.sign(cz)]
    s.tube([sx * 0.05, -0.028, sz * 0.06], [cx, -0.046, cz], 0.016, 0.0085, INK)
    s.column([cx, -0.026, cz], 0.021, 0.052, SILVER)
    s.ellipsoid([cx, -0.086, cz], [0.012, 0.01, 0.012], GOLD, 20)
    s.ring([cx, -0.078, cz], 0.158, 0.0062, TEAL)
    for (let blade = 0; blade < 3; blade++) {
      const a = (blade / 3) * Math.PI * 2 + i
      const [c, d] = [Math.cos(a), Math.sin(a)]
      s.patch(4, 22, (u, v) => {
        const q = 0.008 + v * 0.139
        const width = 0.029 * Math.sin((0.2 + 0.8 * Math.min(1, v * 2.4)) * Math.PI * 0.5) * Math.sqrt(Math.max(0, 1 - v ** 7))
        const w = (u - 0.5) * width
        const twist = 0.55 - v * 0.4
        return { p: [cx + c * q - d * w, -0.09 + w * twist, cz + d * q + c * w], n: unit([d * twist, -1, -c * twist]), kind: i + 1, finish: BRONZE }
      })
    }
    s.tube([sx * 0.05, 0, sz * 0.09], [sx * 0.115, 0.13, sz * 0.1], 0.006, 0.0045, INK)
  }
  for (const sx of [-1, 1]) {
    s.tube([sx * 0.115, 0.13, -0.135], [sx * 0.115, 0.13, 0.135], 0.0058, 0.0058, INK)
    for (const z of [-0.135, 0.135]) s.ellipsoid([sx * 0.115, 0.13, z], [0.0058, 0.0058, 0.0058], INK, 12)
  }
  return done(s, count, { yaw: 0.62, pitch: 0.42, sway: 0.7, hover: 0.016, floor: 0.27 })
}

export function gemini(count: number): Formation {
  const s = new Shape()
  // Matches the flat drawing: hours to degrees, and east on the left.
  const at = (name: keyof typeof STARS): Vec => [
    ((7.86 - STARS[name][0]) * 13.8 * 20 + 20) / 560 - 0.5,
    ((35 - STARS[name][1]) * 20 + 14 - 245) / 560,
    ((STARS[name][2] * 37) % 11) / 70 - 0.07,
  ]
  for (const line of STAR_LINES)
    for (let i = 1; i < line.length; i++) s.tube(at(line[i - 1]), at(line[i]), 0.0011, 0.0011, SILVER)
  for (const name of Object.keys(STARS) as (keyof typeof STARS)[]) {
    const isAlhena = name === 'gamma'
    const r = STARS[name][2] * (isAlhena ? 0.0046 : 0.0027)
    const c = at(name)
    const look = isAlhena ? GOLD : WHITE
    s.ellipsoid(c, [r, r, r], look, isAlhena ? 60 : 28)
    s.loose.push({
      share: isAlhena ? 0.045 : 0.004,
      at: (random) => {
        const h = random() * 2 - 1
        const a = random() * Math.PI * 2
        const q = r * (1.05 + (isAlhena ? 2.2 : 1.9) * random() ** 2.6)
        const n: Vec = [Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)]
        return { p: n.map((v, i) => c[i] + v * q) as Vec, n, kind: GLOW, finish: look }
      },
    })
  }
  s.loose.push({
    share: 0.025,
    at: (random) => ({ p: [random() * 1.5 - 0.75, random() * 1.2 - 0.6, -0.1 - random() * 0.5], n: [0, 0, 1], kind: GLOW, finish: SILVER }),
  })
  return done(s, count, { yaw: 0, pitch: 0, sway: 1.1 })
}
