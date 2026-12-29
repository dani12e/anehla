import { BRONZE, drone, GOLD, house, INK, SILVER, TEAL, TEAL_LINE } from './formations'
import type { Formation } from './formations'
import { finish, Shape, unit } from './shape'
import type { Finish, Vec } from './shape'
import { aroundX, aroundY, aroundZ, multiply } from './turns'
import type { Matrix } from './turns'

/**
 * Three small working machines for the About page, one for each problem:
 * a balance, a day and night, and a landscape with a road and a flight path.
 * Space: x right, y down, z towards the viewer, with the slot's width equal to 1.
 */
export interface Part {
  part: number
  at: Vec
  turn?: Matrix
  size?: number
}
export interface Model {
  parts: Formation[]
  yaw: number
  pitch: number
  /** How far it is raised in its slot. */
  lift: number
  /** How dark its shadow is. */
  shade: number
  /** Where the floor is, for the shadow under the first part. */
  floor: number
  /** Seconds for one full round. */
  round: number
  /** The moment that shows best when nothing moves. */
  still: number
  /** Where everything is at a moment of the round, and where each label points. */
  pose: (t: number) => { parts: Part[]; labels: Vec[] }
}

const make = (build: (s: Shape) => void): Formation => {
  const s = new Shape()
  build(s)
  return { mesh: s.vertices, pieces: s.pieces(), yaw: 0, pitch: 0, sway: 0 }
}
const ease = (v: number) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}
/** Goes from 0 to 1 between two moments. */
const during = (t: number, from: number, to: number) => ease((t - from) / (to - from))
const LIT = finish('#FFD56B', 0)

/** The rent goes up and the beam tips, until the plan slides along and levels it. */
export function balance(): Model {
  const [floor, pivot, arm, drop] = [0.36, -0.22, 0.335, 0.3]
  const stand = make((s) => {
    s.disc([0, floor - 0.012, 0], 0.15, 0.024, BRONZE, 0.007, 80)
    s.disc([0, floor - 0.033, 0], 0.115, 0.02, GOLD, 0.006, 72)
    s.disc([0, floor - 0.052, 0], 0.05, 0.02, TEAL, 0.007, 56)
    s.tube([0, floor - 0.05, 0], [0, pivot, 0], 0.016, 0.0095, SILVER)
    for (const [y, r] of [[0.1, 0.021], [-0.06, 0.018]]) s.disc([0, y, 0], r, 0.016, GOLD, 0.005, 44)
    s.put([0, pivot, 0], [1, 0, 0], Math.PI / 2, 1, () => s.disc([0, 0, 0], 0.032, 0.05, GOLD, 0.007, 56))
    // The scale behind the needle.
    s.wire((t) => [Math.sin((t - 0.5) * 1.1) * 0.17, pivot + Math.cos((t - 0.5) * 1.1) * 0.17, 0.014], 0.0032, GOLD, 40)
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.13
      const at = (r: number): Vec => [Math.sin(a) * r, pivot + Math.cos(a) * r, 0.014]
      s.tube(at(i ? 0.158 : 0.15), at(0.17), 0.0018, 0.0018, GOLD)
    }
  })
  const beam = make((s) => {
    for (const side of [-1, 1]) {
      s.tube([0, 0, 0], [side * arm, 0, 0], 0.0115, 0.0085, SILVER)
      s.ellipsoid([side * arm, 0, 0], [0.017, 0.017, 0.017], GOLD, 32)
      for (let i = 2; i < 10; i++) s.put([side * i * 0.031, 0, 0], [0, 0, 1], Math.PI / 2, 1, () => s.ring([0, 0, 0], 0.0108, 0.0013, BRONZE))
    }
    s.tube([0, 0, 0.03], [0, 0.163, 0.03], 0.005, 0.0015, TEAL)
    s.ellipsoid([0, 0, 0.032], [0.014, 0.014, 0.009], BRONZE, 28)
  })
  const pan = make((s) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6
      s.tube([0, 0.012, 0], [Math.cos(a) * 0.138, drop, Math.sin(a) * 0.138], 0.0024, 0.0024, SILVER)
    }
    s.ring([0, 0.008, 0], 0.006, 0.0028, GOLD)
    s.disc([0, drop + 0.004, 0], 0.142, 0.01, TEAL, 0.004, 72)
    s.ring([0, drop, 0], 0.142, 0.0045, GOLD)
    s.ellipsoid([0, drop + 0.012, 0], [0.05, 0.016, 0.05], BRONZE, 36)
  })
  const savings = make((s) => {
    const stacks: [number, number, number, Finish][] = [[-0.058, 0.03, 5, SILVER], [0.042, 0.05, 8, GOLD], [0.012, -0.05, 12, GOLD]]
    for (const [x, z, coins, look] of stacks)
      for (let k = 0; k < coins; k++) {
        const shift = (n: number) => (((n * 0.618034) % 1) - 0.5) * 0.005
        const c: Vec = [x + shift(k * 3 + coins), -(k + 0.5) * 0.0125, z + shift(k * 5 + 1)]
        s.disc(c, 0.042, 0.0121, look, 0.0025, 40)
        if (k === coins - 1) s.ring([c[0], c[1] - 0.006, c[2]], 0.033, 0.0014, look)
      }
  })
  const home = make((s) => s.put([-0.034, 0, -0.005], [0, 1, 0], 0.45, 1.05, () => house(s, 0, 0, 0)))
  const weight = make((s) => {
    s.column([0, 0, 0], 0.036, 0.062, GOLD, 0.006)
    s.column([0, -0.06, 0], 0.011, 0.014, GOLD, 0.002)
    s.ellipsoid([0, -0.082, 0], [0.018, 0.013, 0.018], GOLD, 32)
  })
  const poise = make((s) => {
    s.put([0, 0, 0], [0, 0, 1], Math.PI / 2, 1, () => {
      s.disc([0, 0, 0], 0.037, 0.046, TEAL, 0.008, 60)
      s.disc([0, 0, 0], 0.0385, 0.012, GOLD, 0.004, 60)
    })
  })

  /** Which way the beam leans once everything has settled. */
  const pull = (t: number) => during(t, 3.1, 3.5) - during(t, 5.6, 8.4)
  const lean = (t: number) => {
    // A soft wobble after the weight lands.
    const since = t - 3.4
    const wobble = since > 0 && since < 3 ? Math.exp(-since * 1.7) * Math.sin(since * 6.2) * 0.07 * Math.min(1, since * 4) : 0
    return pull(t) * 0.2 + wobble
  }
  return {
    parts: [stand, beam, pan, savings, home, weight, poise],
    yaw: -0.13, pitch: 0.24, lift: 0, shade: 1, floor, round: 13, still: 4.9,
    pose: (t) => {
      const angle = lean(t)
      const end = (side: number): Vec => [Math.cos(angle) * arm * side, pivot + Math.sin(angle) * arm * side, 0]
      const [left, right] = [end(-1), end(1)]
      const on = (hook: Vec, x = 0, up = 0, z = 0): Vec => [hook[0] + x, hook[1] + drop - 0.002 - up, hook[2] + z]
      const lifted = 1 - during(t, 2.2, 3.2) + during(t, 11, 12.6)
      const slide = 0.12 - 0.27 * (during(t, 5.6, 8.4) - during(t, 11, 12.6))
      const plan: Vec = [Math.cos(angle) * slide, pivot + Math.sin(angle) * slide, 0]
      return {
        parts: [
          { part: 0, at: [0, 0, 0] },
          { part: 1, at: [0, pivot, 0], turn: aroundZ(angle) },
          { part: 2, at: left }, { part: 2, at: right },
          { part: 3, at: on(left) }, { part: 4, at: on(right) },
          { part: 5, at: on(right, 0.075, lifted * 0.13, 0.055), size: 1 - during(lifted, 0.45, 1) },
          { part: 6, at: plan, turn: aroundZ(angle) },
        ],
        labels: [on(left, 0, -0.078), [plan[0], plan[1] - 0.085, 0], on(right, 0, -0.078)],
      }
    },
  }
}

/** The sun fills a shared battery by day, and the battery lights the homes at night. */
export function dayAndNight(): Model {
  const [floor, deck] = [0.4, 0.1]
  const HOMES: [number, number, number][] = [[0.2, -0.13, -0.5], [0.235, 0.08, -0.25]]
  const PANELS: [number, number][] = [[-0.235, -0.09], [-0.215, 0.11]]
  const post = 0.07
  const wheel = { x: 0, y: deck - 0.02, z: -0.3, r: 0.4 }
  const line = deck - 0.0135

  const stand = make((s) => {
    s.disc([0, floor - 0.012, -0.05], 0.19, 0.024, BRONZE, 0.007, 80)
    s.disc([0, floor - 0.032, -0.05], 0.15, 0.018, GOLD, 0.006, 72)
    s.tube([0, floor - 0.03, -0.05], [0, deck, -0.05], 0.03, 0.022, SILVER)
    s.disc([0, deck + 0.06, -0.05], 0.036, 0.018, GOLD, 0.006, 48)
    s.disc([0, deck, 0], 0.335, 0.022, TEAL, 0.007, 110)
    s.ring([0, deck, 0], 0.336, 0.0065, GOLD)
    s.tube([0, deck + 0.05, -0.05], [0, wheel.y + 0.02, wheel.z], 0.012, 0.012, SILVER)
    for (const [x, z] of PANELS) {
      s.column([x, deck - 0.01, z], 0.02, 0.008, SILVER)
      s.tube([x, deck - 0.01, z], [x, deck - post, z], 0.0065, 0.0065, SILVER)
    }
    // The battery's cage.
    s.disc([0, deck - 0.018, 0], 0.066, 0.016, INK, 0.005, 56)
    s.disc([0, deck - 0.205, 0], 0.066, 0.016, SILVER, 0.005, 56)
    s.column([0, deck - 0.211, 0], 0.02, 0.014, INK)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      s.tube([Math.cos(a) * 0.058, deck - 0.02, Math.sin(a) * 0.058], [Math.cos(a) * 0.058, deck - 0.2, Math.sin(a) * 0.058], 0.003, 0.003, SILVER)
    }
    for (const [x, z, turn] of HOMES) {
      s.put([x, deck - 0.011, z], [0, 1, 0], turn, 1.15, () => house(s, 0, 0, 0))
      s.tube([0.05, line, 0], [x - 0.05, line, z], 0.0032, 0.0032, SILVER)
    }
    for (const [x, z] of PANELS) s.tube([x, line, z], [-0.05, line, 0], 0.0032, 0.0032, SILVER)
  })
  const sky = make((s) => {
    s.put([0, 0, 0], [1, 0, 0], Math.PI / 2, 1, () => {
      s.gear(wheel.r + 0.016, wheel.r - 0.008, 96, 0.012, GOLD)
      s.ring([0, 0, 0], wheel.r - 0.045, 0.0028, BRONZE)
      s.disc([0, 0, 0], 0.03, 0.022, GOLD, 0.006, 48)
    })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6
      s.tube([0, 0, 0], [Math.cos(a) * wheel.r, Math.sin(a) * wheel.r, 0], 0.0055, 0.0035, SILVER)
    }
    // The sun with its rays, and the moon across from it.
    s.ellipsoid([0, -wheel.r, 0.03], [0.05, 0.05, 0.05], GOLD, 60)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const at = (r: number): Vec => [Math.cos(a) * r, Math.sin(a) * r - wheel.r, 0.03]
      s.tube(at(0.06), at(0.08), 0.0038, 0.0014, GOLD)
    }
    s.ellipsoid([0, wheel.r, 0.03], [0.04, 0.04, 0.04], SILVER, 52)
  })
  const board = make((s) => {
    const [w, d] = [0.072, 0.082]
    s.box([0, 0.003, 0], w * 2 + 0.008, 0.008, d * 2 + 0.008, 0.0035, SILVER)
    s.box([0, -0.0025, 0], w * 2 - 0.004, 0.004, d * 2 - 0.004, 0.0015, TEAL)
    for (let i = -1; i <= 1; i++) s.tube([i * w * 0.5, -0.0048, -d], [i * w * 0.5, -0.0048, d], 0.0008, 0.0008, TEAL_LINE)
    for (let i = -2; i <= 2; i++) s.tube([-w, -0.0048, i * d * 0.34], [w, -0.0048, i * d * 0.34], 0.0008, 0.0008, TEAL_LINE)
    s.tube([-0.03, 0.01, 0], [0.03, 0.01, 0], 0.008, 0.008, INK)
  })
  // One unit tall, so that its height can follow the charge.
  const charge = make((s) => s.column([0, 0, 0], 0.049, 1, GOLD, 0.02))
  const light = make((s) => {
    s.box([0.0207, -0.0506, 0.0665], 0.036, 0.0315, 0.004, 0.001, LIT)
    s.box([-0.0605, -0.029, 0], 0.004, 0.05, 0.028, 0.001, LIT)
  })
  const spark = make((s) => s.ellipsoid([0, 0, 0], [0.0085, 0.0085, 0.0085], GOLD, 24))

  return {
    parts: [stand, sky, board, charge, light, spark],
    yaw: 0.2, pitch: 0.36, lift: 0, shade: 0.45, floor, round: 16, still: 11.6,
    pose: (t) => {
      const share = t / 16 // the sun is on the left at the start and on the right halfway
      const angle = share * Math.PI * 2 - Math.PI / 2
      const isDay = t < 8
      const tilt = Math.max(-0.75, Math.min(0.75, angle)) * (1 - during(t, 8, 9.6)) - 0.75 * during(t, 13.5, 16)
      const level = 0.12 + 0.8 * (during(t, 0.8, 7.4) - during(t, 8.6, 15.6))
      const glow = during(t, 8.2, 8.9) - during(t, 15.1, 15.8)
      const wires = isDay
        ? PANELS.map(([x, z]): [Vec, Vec] => [[x, line, z], [-0.05, line, 0]])
        : HOMES.map(([x, z]): [Vec, Vec] => [[0.05, line, 0], [x - 0.05, line, z]])
      const strength = isDay ? during(t, 0.5, 1.2) - during(t, 7, 7.7) : glow
      const sparks = wires.flatMap(([a, b]) => [0, 0.5].map((shift): Part => {
        const s = (t * 0.55 + shift) % 1
        return { part: 5, at: a.map((v, i) => v + (b[i] - v) * s) as Vec, size: strength * Math.min(1, Math.sin(s * Math.PI) * 3) }
      }))
      return {
        parts: [
          { part: 0, at: [0, 0, 0] },
          { part: 1, at: [wheel.x, wheel.y, wheel.z], turn: aroundZ(angle) },
          ...PANELS.map(([x, z]): Part => ({ part: 2, at: [x, deck - post - 0.012, z], turn: multiply(aroundZ(tilt), aroundX(-0.12)) })),
          { part: 3, at: [0, deck - 0.026, 0], turn: [1, 0, 0, 0, level * 0.17, 0, 0, 0, 1] },
          ...HOMES.map(([x, z, turn]): Part => ({ part: 4, at: [x, deck - 0.011, z], turn: aroundY(turn), size: glow > 0.02 ? 1 : 0 })),
          ...sparks,
        ],
        labels: [[-0.27, deck + 0.07, 0.2], [0, deck + 0.1, 0.33], [0.27, deck + 0.07, 0.2]],
      }
    },
  }
}

/** A road goes round the hills while a small aircraft crosses above them. */
export function roadAndAir(): Model {
  const [floor, top] = [0.25, 0.215]
  const WAY: [number, number][] = [[-0.39, 0.02], [-0.35, 0.2], [-0.19, 0.31], [-0.035, 0.22], [0, 0], [0.045, -0.23], [0.2, -0.31], [0.35, -0.2], [0.39, -0.02]]
  const curve = (t: number): [number, number] => {
    const at = Math.max(0, Math.min(0.99999, t)) * (WAY.length - 1)
    const i = Math.floor(at)
    const f = at - i
    const p = (k: number) => WAY[Math.max(0, Math.min(WAY.length - 1, k))]
    return [0, 1].map((k) => {
      const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]
      return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    }) as [number, number]
  }
  const heading = (t: number) => {
    const [a, b] = [curve(t - 0.01), curve(t + 0.01)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }
  const wire = (t: number): Vec => [-0.39 + 0.78 * t, top - 0.13 - 0.92 * t * (1 - t), 0]

  const land = make((s) => {
    s.disc([0, 0.2325, 0], 0.49, 0.035, INK, 0.01, 130)
    s.ring([0, 0.224, 0], 0.49, 0.0055, GOLD)
    // Hills, cut in layers like a surveyor's model.
    const hill = (x: number, z: number, r: number, layers: number, seed: number) => {
      const step = 0.017
      for (let i = 0; i < layers; i++) {
        const shrink = 1 - (i / layers) ** 1.15 * 0.9
        const rim = (u: number): [number, number] => {
          const a = u * Math.PI * 2
          const q = r * shrink * (1 + 0.13 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 3 + seed * 2.3 + i * 0.12))
          return [x + Math.cos(a) * q + i * 0.0022, z + Math.sin(a) * q - i * 0.0015]
        }
        const look = i === layers - 1 ? TEAL_LINE : i % 2 ? TEAL : finish('#17796A', 0.25)
        const [low, high] = [top - i * step, top - (i + 1) * step]
        const out = (u: number): Vec => {
          const [a, b] = [rim(u - 0.004), rim(u + 0.004)]
          return unit([b[1] - a[1], 0, a[0] - b[0]])
        }
        const soft = 0.003
        s.patch(72, 3, (u, v) => {
          const [k, [px, pz], n] = [Math.round(v * 3), rim(u), out(u)]
          const inward = [0, 0, soft * 0.4, soft][k]
          return { p: [px - n[0] * inward, [low, high + soft, high + soft * 0.4, high][k], pz - n[2] * inward], n: unit([n[0], [0, 0, -1, -3][k], n[2]]), finish: look }
        })
        s.patch(72, 1, (u, v) => {
          const [[px, pz], n] = [rim(u), out(u)]
          return { p: v ? [px - n[0] * soft, high, pz - n[2] * soft] : [x, high, z], n: [0, -1, 0], finish: look }
        })
      }
    }
    hill(-0.185, -0.03, 0.135, 8, 0.6)
    hill(0.185, 0.03, 0.13, 7, 2.4)
    hill(-0.13, -0.32, 0.075, 3, 1.5)
    hill(0.15, 0.33, 0.075, 3, 3.6)
    // The road, a thin inlaid strip.
    s.patch(6, 160, (u, v) => {
      const [[x, z], a] = [curve(v), heading(v)]
      const w = (u - 0.5) * 0.034
      return { p: [x - Math.sin(a) * w, top - 0.0035 * Math.sin(u * Math.PI) ** 0.3, z + Math.cos(a) * w], n: [0, -1, 0], finish: SILVER }
    })
    // The wire the aircraft follows.
    s.wire(wire, 0.0024, SILVER, 60)
    for (const side of [0, 1]) {
      const [x, y] = wire(side)
      s.tube([x, top, 0], [x, y, 0], 0.0055, 0.004, SILVER)
      s.ellipsoid([x, y, 0], [0.008, 0.008, 0.008], GOLD, 24)
      s.disc([x, top - 0.003, 0], 0.03, 0.007, GOLD, 0.002, 40)
    }
    s.put([-0.4, top, -0.12], [0, 1, 0], 0.5, 0.8, () => house(s, 0, 0, 0))
    s.put([0.4, top, 0.12], [0, 1, 0], -0.4, 0.8, () => house(s, 0, 0, 0))
  })
  const van = make((s) => {
    s.box([-0.008, -0.024, 0], 0.05, 0.034, 0.032, 0.005, GOLD)
    s.box([0.026, -0.0185, 0], 0.024, 0.023, 0.03, 0.006, TEAL_LINE)
    for (const x of [-0.018, 0.024]) for (const z of [-0.0155, 0.0155])
      s.put([x, -0.0075, z], [1, 0, 0], Math.PI / 2, 1, () => s.disc([0, 0, 0], 0.0075, 0.005, INK, 0.0015, 20))
  })
  const aircraft = { ...drone(), floor: undefined }

  return {
    parts: [land, van, aircraft],
    yaw: -0.3, pitch: 0.6, lift: 0.085, shade: 1, floor, round: 24, still: 3.3,
    pose: (t) => {
      const isBack = t >= 12
      const s = t % 12
      const smooth = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c + (ease(c) - c) * 0.7 }
      const flown = isBack ? 1 - ease((s - 0.8) / 4.4) : ease((s - 0.8) / 4.4)
      const driven = isBack ? 1 - smooth((s - 0.8) / 9.8) : smooth((s - 0.8) / 9.8)
      const [x, y] = wire(flown)
      const [vx, vz] = curve(driven)
      // The van turns round while it waits.
      const facing = -heading(driven) + (isBack ? Math.PI : 0) + Math.PI * during(s, 11, 12)
      const speed = Math.max(0, 1 - Math.abs((s - 3) / 2.2)) * (isBack ? -1 : 1)
      return {
        parts: [
          { part: 0, at: [0, 0, 0] },
          { part: 1, at: [vx, top - 0.004, vz], turn: aroundY(facing) },
          { part: 2, at: [x, y - 0.044, 0], turn: multiply(aroundZ(speed * 0.16), aroundY(0.5)), size: 0.28 },
        ],
        labels: [[vx, top + 0.045, vz], [x, y - 0.165, 0]],
      }
    },
  }
}
