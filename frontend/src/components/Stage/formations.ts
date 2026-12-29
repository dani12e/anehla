import { PARTS } from '../Mark/parts'
import { STARS, STAR_LINES } from '../../pages/HomePage/stars'

/**
 * Every formation is a list of small blocks in its own space:
 * x right, y down, z towards the viewer, with the slot's width equal to 1.
 */
export interface Block {
  p: [number, number, number]
  s: [number, number, number]
  c: RGB
  /** Tilt around x, then turn around z (radians). */
  rx?: number
  rz?: number
  /** Spins around this vertical axis, for rotors. */
  spin?: [number, number]
  /** Position along a wire (0 to 1), for the travelling pulse. */
  flow?: number
}

export interface Formation {
  blocks: Block[]
  yaw: number
  pitch: number
  /** How much it sways and follows the cursor. */
  sway: number
  hover?: number
  /** Height of the floor that catches the shadow, if there is one. */
  floor?: number
}

type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB
const TEAL = hex('#0E5C4F')
const TEAL_LIGHT = hex('#1C7D6D')
const GOLD = hex('#D9A441')
const BRONZE = hex('#7A5C26')
const INK = hex('#1A1D1B')
const WHITE = hex('#FFFFFF')
const GREY = hex('#CECECE')

type Extra = Pick<Block, 'rx' | 'rz' | 'spin' | 'flow'>

/** A solid box made of roughly `cell`-sized blocks. */
function box(out: Block[], x: number, y: number, z: number, w: number, h: number, d: number, cell: number, c: RGB, extra: Extra = {}) {
  const [nx, ny, nz] = [w, h, d].map((size) => Math.max(1, Math.round(size / cell)))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nz; k++) {
        const inside = i > 0 && i < nx - 1 && j > 0 && j < ny - 1 && k > 0 && k < nz - 1
        if (inside) continue
        out.push({
          p: [x + ((i + 0.5) / nx - 0.5) * w, y + ((j + 0.5) / ny - 0.5) * h, z + ((k + 0.5) / nz - 0.5) * d],
          s: [w / nx, h / ny, d / nz],
          c,
          ...extra,
        })
      }
}

/** A string of small blocks between two points. */
function wire(out: Block[], a: number[], b: number[], size: number, c: RGB, from = 0, to = 0) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(1, Math.round(length / (size * 1.5)))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push({
      p: [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as Block['p'],
      s: [size, size, size],
      c,
      flow: to > from ? from + (to - from) * t : undefined,
    })
  }
}

/** The logo: each row of each part is cut to fit the outline exactly. */
export function letterA(layers: number): Formation {
  const context = document.createElement('canvas').getContext('2d')!
  const blocks: Block[] = []
  const unit = 1090
  const row = 18
  const depth = 190
  const colours = { base: BRONZE, middle: TEAL, apex: GOLD }
  for (const name of ['base', 'middle', 'apex'] as const) {
    for (const d of PARTS[name]) {
      const path = new Path2D(d)
      for (let y = 478 + row / 2; y < 1490; y += row) {
        let start = -1
        for (let x = 1620; x <= 2546; x += 2) {
          const inside = context.isPointInPath(path, x, y)
          if (inside && start < 0) start = x
          if (!inside && start >= 0) {
            const width = x - start
            const n = Math.max(1, Math.round(width / row))
            for (let i = 0; i < n; i++)
              for (let k = 0; k < layers; k++)
                blocks.push({
                  p: [(start + ((i + 0.5) * width) / n - 2082) / unit, (y - 984) / unit, (((k + 0.5) / layers - 0.5) * depth) / unit],
                  s: [width / n / unit, row / unit, depth / layers / unit],
                  c: colours[name],
                })
            start = -1
          }
        }
      }
    }
  }
  return { blocks, yaw: -0.5, pitch: 0.1, sway: 1, floor: 506 / unit }
}

/** The savings plan as a landscape of columns. `heightAt` gives 0 (top) to 1 (bottom). */
export function plan(aspect: number, columns: number, heightAt: (x: number) => number): Formation {
  const blocks: Block[] = []
  const cell = 1 / columns
  for (let i = 0; i < columns; i++) {
    const x = (i + 0.5) / columns
    const top = heightAt(x)
    const height = (1 - top) * aspect
    const n = Math.max(1, Math.round(height / cell))
    for (let j = 0; j < n; j++)
      for (let k = 0; k < 4; k++) {
        if (k > 0 && k < 3 && j < n - 1) continue
        blocks.push({
          p: [x - 0.5, aspect / 2 - ((j + 0.5) * height) / n, (k - 1.5) * cell],
          s: [cell, height / n, cell],
          c: x < 0.25 ? WHITE : GOLD,
        })
      }
  }
  return { blocks, yaw: 0, pitch: 0.24, sway: 0.12, floor: aspect / 2 }
}

export function solarGrid(): Formation {
  const blocks: Block[] = []
  const floor = 0.2
  // Six tilted panels on legs.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -0.4 + i * 0.135
      const z = -0.17 + j * 0.24
      const tilt = -0.6
      for (let a = 0; a < 7; a++)
        for (let b = 0; b < 9; b++) {
          const v = ((b + 0.5) / 9 - 0.5) * 0.165
          const edge = a === 0 || a === 6 || b === 0 || b === 8
          blocks.push({
            p: [x + ((a + 0.5) / 7 - 0.5) * 0.12, floor - 0.085 - v * Math.sin(-tilt), z + v * Math.cos(tilt) * -1],
            s: [0.12 / 7, 0.007, 0.165 / 9],
            c: edge ? GREY : (a + b) % 5 === 0 ? TEAL_LIGHT : TEAL,
            rx: tilt,
          })
        }
      wire(blocks, [x, floor, z], [x, floor - 0.08, z], 0.01, INK)
    }
  // Shared battery, charged part of the way.
  box(blocks, 0.07, floor - 0.05, 0, 0.11, 0.1, 0.11, 0.0155, GOLD)
  box(blocks, 0.07, floor - 0.13, 0, 0.11, 0.06, 0.11, 0.0155, GREY)
  box(blocks, 0.07, floor - 0.168, 0, 0.05, 0.015, 0.05, 0.0155, INK)
  // Three homes.
  for (const [x, z] of [[0.3, -0.24], [0.42, 0], [0.3, 0.24]]) {
    box(blocks, x, floor - 0.04, z, 0.1, 0.08, 0.1, 0.0165, WHITE)
    box(blocks, x - 0.052, floor - 0.028, z, 0.006, 0.05, 0.026, 0.0165, TEAL)
    for (let r = 0; r < 4; r++) box(blocks, x, floor - 0.0865 - r * 0.0135, z, 0.114, 0.0135, 0.12 - r * 0.031, 0.0175, BRONZE)
  }
  const y = floor - 0.006
  wire(blocks, [-0.4, y, -0.05], [0.015, y, -0.05], 0.009, INK, 0, 0.5)
  wire(blocks, [0.125, y, 0], [0.365, y, 0], 0.009, INK, 0.55, 1)
  wire(blocks, [0.18, y, 0], [0.18, y, -0.24], 0.009, INK, 0.65, 0.85)
  wire(blocks, [0.18, y, -0.24], [0.25, y, -0.24], 0.009, INK, 0.85, 1)
  wire(blocks, [0.18, y, 0], [0.18, y, 0.24], 0.009, INK, 0.65, 0.85)
  wire(blocks, [0.18, y, 0.24], [0.25, y, 0.24], 0.009, INK, 0.85, 1)
  return { blocks, yaw: 0.5, pitch: 0.55, sway: 0.5, floor }
}

export function drone(): Formation {
  const blocks: Block[] = []
  box(blocks, 0, -0.02, 0, 0.17, 0.045, 0.23, 0.0135, TEAL)
  box(blocks, 0, -0.052, 0, 0.11, 0.022, 0.15, 0.0135, INK)
  box(blocks, 0, -0.018, 0.12, 0.045, 0.03, 0.02, 0.012, INK)
  box(blocks, 0, 0.065, 0, 0.13, 0.095, 0.13, 0.015, GOLD)
  box(blocks, 0, 0.065, 0.0665, 0.022, 0.097, 0.004, 0.012, BRONZE)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const cx = sx * 0.27
      const cz = sz * 0.24
      wire(blocks, [sx * 0.07, -0.025, sz * 0.09], [cx, -0.045, cz], 0.017, INK)
      box(blocks, cx, -0.055, cz, 0.034, 0.045, 0.034, 0.0115, GREY)
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2
        blocks.push({ p: [cx + Math.cos(a) * 0.155, -0.075, cz + Math.sin(a) * 0.155], s: [0.013, 0.013, 0.013], c: TEAL })
      }
      for (let blade = 0; blade < 3; blade++)
        for (let i = 1; i < 11; i++) {
          const a = (blade / 3) * Math.PI * 2
          const r = 0.013 * i
          blocks.push({ p: [cx + Math.cos(a) * r, -0.088, cz + Math.sin(a) * r], s: [0.014, 0.004, 0.017], c: BRONZE, spin: [cx, cz] })
        }
      wire(blocks, [sx * 0.06, 0, sz * 0.09], [sx * 0.105, 0.125, sz * 0.09], 0.01, INK)
    }
  return { blocks, yaw: 0.62, pitch: 0.42, sway: 0.7, hover: 0.016, floor: 0.27 }
}

export function gemini(): Formation {
  const blocks: Block[] = []
  // Matches the flat drawing: hours to degrees, and east on the left.
  const at = (name: keyof typeof STARS): Block['p'] => [
    ((7.86 - STARS[name][0]) * 13.8 * 20 + 20) / 560 - 0.5,
    ((35 - STARS[name][1]) * 20 + 14 - 245) / 560,
    ((STARS[name][2] * 37) % 11) / 70 - 0.07,
  ]
  for (const line of STAR_LINES)
    for (let i = 1; i < line.length; i++) wire(blocks, at(line[i - 1]), at(line[i]), 0.0036, GREY)
  for (const name of Object.keys(STARS) as (keyof typeof STARS)[]) {
    const [x, y, z] = at(name)
    const gold = name === 'gamma'
    const radius = STARS[name][2] * (gold ? 0.0052 : 0.0034)
    const n = gold ? 420 : Math.round(24 + STARS[name][2] * 14)
    for (let i = 0; i < n; i++) {
      // Even spread over a sphere.
      const h = 1 - (2 * (i + 0.5)) / n
      const a = i * 2.39996
      const r = Math.sqrt(1 - h * h)
      const size = (radius * 3.1) / Math.sqrt(n)
      blocks.push({
        p: [x + Math.cos(a) * r * radius, y + h * radius, z + Math.sin(a) * r * radius],
        s: [size, size, size],
        c: gold ? GOLD : WHITE,
        rz: a,
        rx: h,
      })
    }
  }
  return { blocks, yaw: 0, pitch: 0, sway: 1.1 }
}
