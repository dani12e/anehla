import { PARTS } from '../Mark/parts'
import { STARS, STAR_LINES } from '../../pages/HomePage/stars'
import { finish, LOWER, outlineOf, Shape, unit, UPPER } from './shape'
import type { Finish, Vec } from './shape'

/**
 * The five forms on the homepage, and the components that fly between two of them.
 * Space: x right, y down, z towards the viewer, with the slot's width equal to 1.
 */
export interface Formation {
  /** The solid surface, as triangles. */
  mesh: Float32Array
  /** Which piece each corner of the solid belongs to. */
  pieces: Float32Array
  yaw: number
  pitch: number
  /** How much it sways and follows the cursor. */
  sway: number
  hover?: number
  /** Height of the floor that catches the shadow, if there is one. */
  floor?: number
  /** How far the shadow's edge spreads. */
  blur?: number
  /** Faint points of light around the stars: x, y, z and whether it is gold. */
  glow?: Float32Array
  /** How far the form sits to the right of its slot's middle. */
  shift?: number
}
type Look = Omit<Formation, 'mesh' | 'pieces'>

/** Centres of the drone's rotors, as x and z. */
export const ROTORS = [-0.27, -0.24, 0.27, -0.24, -0.27, 0.24, 0.27, 0.24]

export const TEAL = finish('#0E5C4F', 0.25)
export const TEAL_LINE = finish('#6FAEA2', 0.5)
export const GOLD = finish('#D9A441', 1)
export const BRONZE = finish('#97702F', 1)
export const INK = finish('#2A2F2C', 0.5)
export const PALE = finish('#E9ECEA', 0.1)
export const SILVER = finish('#C9CDCB', 0.85)
const WHITE = finish('#FFFFFF', 0.1)

const done = (shape: Shape, look: Look): Formation => ({
  mesh: shape.vertices,
  pieces: shape.pieces(),
  ...look,
})

/** The flat drawing's own units: both drawings must line up with the same labels. */
const DRAWN = 1310
/** How far the upper and lower parts of the logo move when it opens. */
export const OPENING = 120 / DRAWN

/** The logo, cut from solid gold, enamel and bronze, on pins that show when it opens. */
export function letterA(): Formation {
  const at = (x: number, y: number): [number, number] => [(x - 2082) / DRAWN, (y - 985) / DRAWN]
  const shape = new Shape()
  const looks = { base: [BRONZE, LOWER], middle: [TEAL, 0], apex: [GOLD, UPPER] } as const
  for (const name of ['base', 'middle', 'apex'] as const)
    for (const path of PARTS[name]) {
      shape.piece({ base: 0, middle: 0.4, apex: 0.9 }[name])
      shape.extrude(outlineOf(path).map(([x, y]) => at(x, y)), 175 / DRAWN, 13 / DRAWN, looks[name][0], looks[name][1])
    }
  for (const [x, top, bottom, upper, lower] of [[1922, 880, 1060, UPPER, 0], [2256, 880, 1060, UPPER, 0], [1806, 1240, 1410, 0, LOWER], [2352, 1240, 1410, 0, LOWER]]) {
    shape.piece(1)
    shape.patch(20, 1, (u, v) => {
      const a = u * Math.PI * 2
      const [px, py] = at(x, v ? bottom : top)
      return { p: [px + (Math.cos(a) * 11) / DRAWN, py, (Math.sin(a) * 11) / DRAWN], n: [Math.cos(a), 0, Math.sin(a)], finish: SILVER, kind: v ? lower : upper }
    })
  }
  return done(shape, { yaw: -0.3, pitch: 0.07, sway: 0.3, floor: at(0, 1489.5)[1], shift: (2082 - 1600) / DRAWN - 0.5 })
}

/** Monthly savings as stacks of coins. `heightAt` gives 0 (top) to 1 (bottom). */
export function plan(aspect: number, heightAt: (x: number) => number): Formation {
  const shape = new Shape()
  const isNarrow = aspect > 0.4
  const stacks = isNarrow ? 9 : 17
  const step = 1 / stacks
  const r = step * 0.42
  const thick = r * (isNarrow ? 0.24 : 0.27)
  const floor = aspect / 2
  const wobble = (n: number) => (((n * 0.618034) % 1) - 0.5) * r * 0.09
  const coin = (c: Vec, look: Finish, isTop: boolean) => {
    shape.disc(c, r, thick * 0.97, look, thick * 0.2, isTop ? 48 : 28, isTop ? 0 : r * 0.75)
    if (!isTop) return
    shape.ring([c[0], c[1] - thick * 0.48, c[2]], r * 0.8, thick * 0.12, look)
    shape.disc([c[0], c[1] - thick * 0.5, c[2]], r * 0.3, thick * 0.3, look, thick * 0.1)
  }
  for (let i = 0; i < stacks; i++) {
    const x = (i + 0.5) * step
    const coins = Math.max(1, Math.round(((1 - heightAt(x)) * aspect) / thick))
    for (let k = 0; k < coins; k++) {
      shape.piece((i / stacks) * 0.62 + (k / (aspect / thick)) * 0.38)
      coin([x - 0.5 + wobble(i * 7 + k * 3), floor - (k + 0.5) * thick, wobble(i * 5 + k * 4 + 1)], x < 0.25 ? SILVER : GOLD, k === coins - 1)
    }
  }
  return done(shape, { yaw: 0, pitch: 0.3, sway: 0.12, floor, blur: 0.022 })
}

/** A small home with a gabled roof, standing on the floor. */
export function house(s: Shape, x: number, floor: number, z: number) {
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

/** A solar panel on its stand. */
function panel(s: Shape, x: number, floor: number, z: number) {
  const [rise, run] = [Math.sin(0.6) * 0.085, Math.cos(0.6) * 0.085]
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

export function solarGrid(): Formation {
  const floor = 0.2
  const s = new Shape()
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      s.piece()
      panel(s, -0.4 + i * 0.137, floor, -0.17 + j * 0.24)
    }
  // Shared battery, charged part of the way.
  const [bx, r] = [0.07, 0.058]
  s.piece()
  s.tube([bx, floor, 0], [bx, floor - 0.105, 0], r * 0.985, r * 0.985, GOLD)
  s.column([bx, floor - 0.105, 0], r * 0.985, 0.066, PALE)
  for (const y of [0.004, 0.106, 0.158]) s.ring([bx, floor - y, 0], r, 0.004, SILVER)
  s.column([bx, floor - 0.168, 0], 0.022, 0.018, INK)
  // Three homes with gabled roofs.
  for (const [x, z] of [[0.3, -0.24], [0.43, 0], [0.3, 0.24]]) {
    s.piece()
    house(s, x, floor, z)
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
  for (const [a, b, flow] of wires) {
    s.piece()
    s.tube(a, b, t, t, INK, flow)
  }
  for (const z of [-0.24, 0, 0.24]) s.ellipsoid([0.18, y, z], [t * 1.6, t * 1.6, t * 1.6], INK, 14)
  return done(s, { yaw: 0.5, pitch: 0.55, sway: 0.5, floor })
}

export function drone(frame = INK): Formation {
  const s = new Shape()
  s.ellipsoid([0, -0.028, 0], [0.108, 0.038, 0.15], TEAL, 56)
  s.ellipsoid([0, -0.05, -0.012], [0.058, 0.024, 0.088], INK, 44)
  s.ellipsoid([0, -0.018, 0.137], [0.021, 0.017, 0.018], INK, 24)
  s.ellipsoid([0, -0.018, 0.149], [0.0085, 0.0085, 0.008], SILVER, 18)
  s.piece()
  s.box([0, 0.07, 0], 0.13, 0.095, 0.13, 0.009, GOLD)
  s.box([0, 0.07, 0], 0.02, 0.0965, 0.1315, 0.009, BRONZE)
  s.column([0, 0.028, 0], 0.034, 0.03, frame)
  for (let i = 0; i < 4; i++) {
    const [cx, cz] = [ROTORS[i * 2], ROTORS[i * 2 + 1]]
    const [sx, sz] = [Math.sign(cx), Math.sign(cz)]
    s.piece()
    s.tube([sx * 0.05, -0.028, sz * 0.06], [cx, -0.046, cz], 0.016, 0.0085, frame)
    s.column([cx, -0.026, cz], 0.021, 0.052, SILVER)
    s.ellipsoid([cx, -0.086, cz], [0.012, 0.01, 0.012], GOLD, 20)
    s.piece()
    s.ring([cx, -0.078, cz], 0.158, 0.0062, TEAL)
    s.piece()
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
    s.piece()
    s.tube([sx * 0.05, 0, sz * 0.09], [sx * 0.115, 0.13, sz * 0.1], 0.006, 0.0045, frame)
  }
  for (const sx of [-1, 1]) {
    s.piece()
    s.tube([sx * 0.115, 0.13, -0.135], [sx * 0.115, 0.13, 0.135], 0.0058, 0.0058, frame)
    for (const z of [-0.135, 0.135]) s.ellipsoid([sx * 0.115, 0.13, z], [0.0058, 0.0058, 0.0058], INK, 12)
  }
  return done(s, { yaw: 0.62, pitch: 0.42, sway: 0.7, hover: 0.016, floor: 0.27 })
}

const COPPER = finish('#C77B45', 1)
const RED = finish('#A8432F', 0.1)

/** Mechanical and electronic components, each its own piece, floating in a loose cloud. */
export function components(): Formation {
  const s = new Shape()
  const leg = (x: number, z: number, from: number, to: number) => s.tube([x, from, z], [x, to, z], 0.0022, 0.0022, SILVER)
  const chip = (w: number, d: number, legs: number) => {
    s.box([0, 0, 0], w, 0.018, d, 0.003, INK)
    s.disc([-w * 0.36, -0.0095, -d * 0.32], 0.004, 0.002, SILVER)
    for (let i = 0; i < legs; i++)
      for (const side of [-1, 1]) {
        const x = ((i + 0.5) / legs - 0.5) * w * 0.92
        s.box([x, 0.002, side * (d / 2 + 0.006)], 0.006, 0.0025, 0.016, 0.001, SILVER)
        s.box([x, 0.009, side * (d / 2 + 0.0135)], 0.006, 0.015, 0.0025, 0.001, SILVER)
      }
  }
  const capacitor = (r: number, h: number, look: Finish) => {
    s.disc([0, 0, 0], r, h, look, r * 0.16, 36)
    s.disc([0, -h / 2, 0], r * 0.84, 0.002, SILVER)
    s.ring([0, h * 0.32, 0], r, r * 0.07, look)
    leg(-r * 0.4, 0, h / 2, h / 2 + 0.03)
    leg(r * 0.4, 0, h / 2, h / 2 + 0.03)
  }
  const resistor = () => {
    s.tube([-0.075, 0, 0], [0.075, 0, 0], 0.0022, 0.0022, SILVER)
    s.tube([-0.026, 0, 0], [0.026, 0, 0], 0.0105, 0.0105, PALE)
    for (const x of [-0.026, 0.026]) s.ellipsoid([x, 0, 0], [0.01, 0.0135, 0.0135], PALE, 22)
    for (const [x, look] of [[-0.014, TEAL], [-0.003, GOLD], [0.008, RED]] as [number, Finish][]) s.tube([x - 0.0028, 0, 0], [x + 0.0028, 0, 0], 0.0109, 0.0109, look)
  }
  const gear = (r: number, teeth: number, look: Finish) => {
    s.gear(r, r * 0.3, teeth, r * 0.3, look)
    s.ring([0, -r * 0.15, 0], r * 0.42, r * 0.05, look)
    s.ring([0, r * 0.15, 0], r * 0.42, r * 0.05, look)
  }
  const coil = () => {
    s.ring([0, 0, 0], 0.04, 0.0125, INK)
    s.wire((t) => {
      const [a, b] = [t * Math.PI * 1.85, t * Math.PI * 2 * 26]
      const q = 0.04 + Math.cos(b) * 0.0155
      return [Math.cos(a) * q, Math.sin(b) * 0.0155, Math.sin(a) * q]
    }, 0.0026, COPPER, 320, 6)
  }
  const motor = () => {
    s.disc([0, 0, 0], 0.036, 0.05, SILVER, 0.005, 44)
    s.disc([0, 0.03, 0], 0.03, 0.014, INK, 0.003, 36)
    s.disc([0, -0.028, 0], 0.013, 0.01, GOLD)
    s.tube([0, -0.025, 0], [0, -0.066, 0], 0.005, 0.005, SILVER)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      s.box([Math.cos(a) * 0.0355, 0.004, Math.sin(a) * 0.0355], 0.004, 0.026, 0.004, 0.0015, COPPER)
    }
  }
  const bearing = () => {
    s.ring([0, 0, 0], 0.041, 0.0075, SILVER)
    s.ring([0, 0, 0], 0.02, 0.0065, SILVER)
    for (let i = 0; i < 9; i++) s.ellipsoid([Math.cos((i / 9) * Math.PI * 2) * 0.0305, 0, Math.sin((i / 9) * Math.PI * 2) * 0.0305], [0.0078, 0.0078, 0.0078], GOLD, 18)
  }
  const bolt = () => {
    s.put([0, -0.03, 0], [1, 0, 0], Math.PI / 2, 1, () =>
      s.extrude(Array.from({ length: 6 }, (_, i): [number, number] => [Math.cos((i / 6) * Math.PI * 2) * 0.02, Math.sin((i / 6) * Math.PI * 2) * 0.02]), 0.016, 0.002, SILVER))
    s.disc([0, 0.008, 0], 0.0095, 0.062, SILVER, 0.002)
    s.wire((t) => [Math.cos(t * 56) * 0.0097, -0.008 + t * 0.044, Math.sin(t * 56) * 0.0097], 0.0017, SILVER, 200, 5)
  }
  const cell = () => {
    s.disc([0, 0, 0], 0.021, 0.09, TEAL, 0.003, 36)
    s.disc([0, -0.028, 0], 0.0213, 0.022, GOLD, 0.001, 36)
    s.disc([0, -0.047, 0], 0.009, 0.007, SILVER)
  }
  const board = () => {
    s.box([0, 0, 0], 0.25, 0.007, 0.17, 0.003, TEAL)
    s.put([-0.03, -0.014, -0.012], [0, 1, 0], 0, 1, () => chip(0.066, 0.05, 7))
    s.put([0.066, -0.01, 0.034], [0, 1, 0], Math.PI / 2, 0.7, () => chip(0.05, 0.034, 5))
    for (const [x, z] of [[0.078, -0.052], [0.105, -0.052]]) s.put([x, -0.018, z], [0, 1, 0], 0, 0.62, () => capacitor(0.017, 0.044, INK))
    for (let i = 0; i < 7; i++) {
      const z = -0.034 + i * 0.0075
      s.box([0.031, -0.0036, z], 0.05, 0.0014, 0.0018, 0.0005, GOLD)
      s.box([0.056 + i * 0.0015, -0.0036, z + 0.012], 0.0018, 0.0014, 0.024, 0.0005, GOLD)
      s.box([-0.088, -0.0036, z], 0.046, 0.0014, 0.0018, 0.0005, GOLD)
      s.box([-0.09 + i * 0.013, -0.004, 0.073], 0.007, 0.002, 0.014, 0.0005, GOLD)
      s.box([-0.055 + i * 0.013, -0.006, 0.045], 0.0075, 0.005, 0.004, 0.001, i % 3 ? INK : PALE)
    }
    for (const x of [-0.115, 0.115]) for (const z of [-0.075, 0.075]) s.ring([x, -0.0035, z], 0.005, 0.0016, GOLD)
  }
  // Each one: where it floats, how it is turned, how big it is.
  const list: [() => void, Vec, number][] = [
    [board, [0.02, 0.02, 0.02], 1.25],
    [() => gear(0.085, 16, GOLD), [-0.27, -0.13, 0.05], 1.05],
    [() => gear(0.055, 12, SILVER), [-0.15, -0.24, -0.02], 1],
    [() => gear(0.05, 12, BRONZE), [0.33, 0.17, 0.05], 1.1],
    [motor, [0.27, -0.12, 0.08], 1.35],
    [motor, [-0.34, 0.16, 0.0], 1.1],
    [coil, [-0.16, 0.2, 0.1], 1.25],
    [coil, [0.42, -0.02, -0.1], 1],
    [bearing, [0.12, -0.25, 0.04], 1.2],
    [bearing, [-0.45, 0.0, 0.06], 0.9],
    [() => chip(0.08, 0.06, 7), [0.14, 0.23, 0.12], 1.1],
    [() => chip(0.055, 0.04, 5), [-0.42, -0.2, -0.05], 1],
    [() => capacitor(0.02, 0.055, TEAL), [0.44, -0.2, 0.04], 1.1],
    [() => capacitor(0.017, 0.044, INK), [-0.02, 0.29, 0.0], 1.1],
    [resistor, [0.22, 0.02, 0.2], 1.1],
    [resistor, [-0.05, -0.17, 0.16], 1.1],
    [resistor, [-0.28, 0.29, 0.06], 1],
    [bolt, [-0.17, 0.02, 0.2], 1.1],
    [bolt, [0.4, 0.28, 0.02], 1],
    [bolt, [0.03, -0.32, 0.05], 1],
    [cell, [0.25, -0.29, -0.04], 1],
    [cell, [-0.48, 0.24, -0.04], 0.95],
  ]
  list.forEach(([build, at, size], i) => {
    // The board comes first and keeps still, with its parts facing the visitor.
    s.piece(i ? undefined : 0.5)
    s.put(at, i ? [Math.sin(i * 2.1), Math.cos(i * 1.3) * 0.6, Math.sin(i * 0.7 + 1)] : [1, 0.35, 0.2], i ? 0.5 + ((i * 0.618) % 1) * 1.1 : -0.95, size, build)
  })
  return { mesh: s.vertices, pieces: s.pieces(), yaw: 0, pitch: 0, sway: 0 }
}

export function gemini(): Formation {
  const s = new Shape()
  // Matches the flat drawing: hours to degrees, and east on the left.
  const at = (name: keyof typeof STARS): Vec => [
    ((7.86 - STARS[name][0]) * 13.8 * 20 + 20) / 560 - 0.5,
    ((35 - STARS[name][1]) * 20 + 14 - 245) / 560,
    ((STARS[name][2] * 37) % 11) / 70 - 0.07,
  ]
  const glow: number[] = []
  const shine = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
  // From west to east, each star lights up and then the lines that leave it.
  const turnOf = (c: Vec) => 0.5 - c[0] * 0.9
  for (const line of STAR_LINES)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [at(line[i - 1]), at(line[i])]
      s.piece(Math.min(1, Math.max(turnOf(a), turnOf(b)) + 0.08))
      s.tube(a, b, 0.0011, 0.0011, SILVER)
    }
  for (const name of Object.keys(STARS) as (keyof typeof STARS)[]) {
    const isAlhena = name === 'gamma'
    const r = STARS[name][2] * (isAlhena ? 0.0046 : 0.0027)
    const c = at(name)
    s.piece(Math.max(0, Math.min(1, turnOf(c))))
    s.ellipsoid(c, [r, r, r], isAlhena ? GOLD : WHITE, isAlhena ? 60 : 28)
    for (let i = 0; i < (isAlhena ? 2600 : 220); i++) {
      const n = glow.length
      const h = shine(n) * 2 - 1
      const a = shine(n + 1) * Math.PI * 2
      const q = r * (1.05 + (isAlhena ? 2.2 : 1.9) * shine(n + 2) ** 2.6)
      const flat = Math.sqrt(1 - h * h)
      glow.push(c[0] + Math.cos(a) * flat * q, c[1] + h * q, c[2] + Math.sin(a) * flat * q, Number(isAlhena))
    }
  }
  for (let i = 0; i < 1400; i++) glow.push(shine(i + 0.3) * 1.5 - 0.75, shine(i + 0.5) * 1.2 - 0.6, -0.1 - shine(i + 0.7) * 0.5, 0)
  return done(s, { yaw: 0, pitch: 0, sway: 1.1, glow: new Float32Array(glow) })
}

/** Where each project travels in the orrery: distance from the star, height, and its size. */
export const ORBITS = [
  { radius: 0.215, height: -0.03, size: 0.95, teeth: 26 },
  { radius: 0.335, height: 0.005, size: 0.85, teeth: 34 },
  { radius: 0.455, height: 0.04, size: 0.33, teeth: 42 },
]
const POST = 0.055

/**
 * The orrery on the About page: a clockwork model with a star at its centre.
 * Order: stand, dial, star, small gears, then an arm and its project for each orbit.
 */
export function orrery(): Formation[] {
  const make = (build: (s: Shape) => void): Formation => {
    const s = new Shape()
    build(s)
    return { mesh: s.vertices, pieces: s.pieces(), yaw: 0, pitch: 0, sway: 0 }
  }
  const shine = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1

  const stand = make((s) => {
    s.disc([0, 0.25, 0], 0.15, 0.022, BRONZE, 0.007, 72)
    s.disc([0, 0.229, 0], 0.115, 0.02, GOLD, 0.006, 72)
    s.disc([0, 0.212, 0], 0.07, 0.016, BRONZE, 0.005, 60)
    s.tube([0, 0.22, 0], [0, -0.2, 0], 0.011, 0.007, SILVER)
    s.disc([0, 0.14, 0], 0.026, 0.05, TEAL, 0.008, 44)
    s.disc([0, 0.105, 0], 0.019, 0.012, GOLD, 0.004, 44)
    s.disc([0, -0.075, 0], 0.017, 0.014, GOLD, 0.004, 44)
    // Four brackets carry the dial.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      const at = (r: number, y: number): Vec => [Math.cos(a) * r, y, Math.sin(a) * r]
      s.tube(at(0.02, 0.15), at(0.54, 0.115), 0.006, 0.004, SILVER)
    }
  })
  const dial = make((s) => {
    s.ring([0, 0.112, 0], 0.54, 0.0055, GOLD)
    s.ring([0, 0.112, 0], 0.505, 0.0028, GOLD)
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const [r, thick] = i % 6 ? [0.514, 0.0013] : [0.505, 0.003]
      s.tube([Math.cos(a) * r, 0.112, Math.sin(a) * r], [Math.cos(a) * 0.54, 0.112, Math.sin(a) * 0.54], thick, thick, GOLD)
    }
  })
  const star = make((s) => {
    s.ellipsoid([0, 0, 0], [0.055, 0.055, 0.055], GOLD, 72)
    s.put([0, 0, 0], [1, 0, 0.4], 0.5, 1, () => s.ring([0, 0, 0], 0.078, 0.0022, SILVER))
    s.put([0, 0, 0], [1, 0, -0.9], 1.2, 1, () => s.ring([0, 0, 0], 0.085, 0.0022, SILVER))
  })
  const pinion = make((s) => {
    s.gear(0.034, 0.008, 12, 0.02, BRONZE)
    s.tube([0, 0.115, 0], [0, -0.02, 0], 0.005, 0.005, SILVER)
    s.disc([0, -0.018, 0], 0.009, 0.008, GOLD, 0.003, 26)
  })
  const arms = ORBITS.map(({ radius, height, teeth }, i) => make((s) => {
    s.put([0, height, 0], [0, 1, 0], 0, 1, () => s.gear(0.05 + i * 0.016, 0.012, teeth, 0.014, [GOLD, SILVER, GOLD][i]))
    s.tube([0.02, height, 0], [radius, height, 0], 0.0058, 0.0042, SILVER)
    s.tube([-0.02, height, 0], [-0.085 - i * 0.02, height, 0], 0.0058, 0.0048, SILVER)
    s.ellipsoid([-0.095 - i * 0.02, height, 0], [0.017, 0.013, 0.013], BRONZE, 28) // the counterweight
    s.tube([radius, height + 0.008, 0], [radius, height - POST, 0], 0.0048, 0.0036, SILVER)
    s.ellipsoid([radius, height + 0.008, 0], [0.0085, 0.0085, 0.0085], GOLD, 22)
    if (i < 2) s.disc([radius, height - POST, 0], 0.094 + i * 0.006, 0.007, TEAL, 0.0025, 56)
  }))
  const savings = make((s) => {
    const stacks: [number, number, number, Finish][] = [[-0.052, 0.022, 4, SILVER], [0.036, 0.046, 7, GOLD], [0.018, -0.042, 11, GOLD]]
    for (const [x, z, coins, look] of stacks)
      for (let k = 0; k < coins; k++) {
        const y = -0.0075 - (k + 0.5) * 0.0125
        const [dx, dz] = [(shine(k + x) - 0.5) * 0.005, (shine(k + z) - 0.5) * 0.005]
        s.disc([x + dx, y, z + dz], 0.04, 0.0121, look, 0.0025, 40)
        if (k === coins - 1) s.ring([x + dx, y - 0.006, z + dz], 0.031, 0.0014, look)
      }
  })
  const grid = make((s) => {
    house(s, 0.045, -0.007, 0.03)
    panel(s, -0.045, -0.007, 0.0)
  })
  const aircraft = drone(SILVER)
  return [stand, dial, star, pinion, arms[0], savings, arms[1], grid, arms[2], { ...aircraft, floor: undefined }]
}
