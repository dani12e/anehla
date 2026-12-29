/** Builds smooth surfaces out of triangles, then scatters grains over them. */

export type Vec = [number, number, number]
export interface Finish { colour: Vec; metal: number }
export interface Point { p: Vec; n: Vec; finish: Finish; kind?: number; flow?: number }

/** Numbers per point: place 3, flow, normal 3, kind, colour 3, metal. */
export const POINT_SIZE = 12
/**
 * Kinds 1 to 4 spin with that rotor. Glow points are grains only, always drawn.
 * Upper and lower move apart when the logo opens.
 */
export const GLOW = 6
export const UPPER = 7
export const LOWER = 8

export const finish = (hex: string, metal: number): Finish => ({
  colour: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Vec,
  metal,
})
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

/** A list of numbers that grows in place, so that building a form stays quick. */
class Numbers {
  private data = new Float32Array(1 << 16)
  length = 0
  add({ p, n, finish: f, kind = 0, flow = -9 }: Point) {
    if (this.length + POINT_SIZE > this.data.length) {
      const bigger = new Float32Array(this.data.length * 2)
      bigger.set(this.data)
      this.data = bigger
    }
    const { data } = this
    let i = this.length
    data[i++] = p[0]; data[i++] = p[1]; data[i++] = p[2]; data[i++] = flow
    data[i++] = n[0]; data[i++] = n[1]; data[i++] = n[2]; data[i++] = kind
    data[i++] = f.colour[0]; data[i++] = f.colour[1]; data[i++] = f.colour[2]; data[i++] = f.metal
    this.length = i
  }
  get all() { return this.data.subarray(0, this.length) }
}

const pack = ({ p, n, finish: f, kind = 0, flow = -9 }: Point) => [...p, flow, ...n, kind, ...f.colour, f.metal]

export class Shape {
  private numbers = new Numbers()
  get vertices() { return this.numbers.all }
  /** Grains that never belong to a surface: halos, dust, falling light. */
  /** Where each separate piece starts, counted in numbers. */
  private starts: number[] = []
  loose: { share: number; at: (random: () => number) => Point }[] = []

  /** Everything built from here on moves as one piece when the form comes apart. */
  piece() {
    this.starts.push(this.vertices.length)
  }

  /** Builds something around zero, then turns it and puts it in its place. */
  put(centre: Vec, axis: Vec, angle: number, size: number, build: () => void) {
    const from = this.vertices.length
    build()
    const [x, y, z] = unit(axis)
    const [c, s, t] = [Math.cos(angle), Math.sin(angle), 1 - Math.cos(angle)]
    const turn = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]
    const v = this.vertices
    for (let i = from; i < v.length; i += POINT_SIZE)
      for (const [at, scale, add] of [[i, size, centre], [i + 4, 1, [0, 0, 0]]] as const) {
        const p = [v[at], v[at + 1], v[at + 2]]
        for (let r = 0; r < 3; r++) v[at + r] = add[r] + scale * (turn[r * 3] * p[0] + turn[r * 3 + 1] * p[1] + turn[r * 3 + 2] * p[2])
      }
  }

  /** For every corner: the middle of its piece, and a number that tells pieces apart. */
  pieces(): Float32Array {
    const v = this.vertices
    const out = new Float32Array((v.length / POINT_SIZE) * 4)
    const starts = this.starts[0] === 0 ? this.starts : [0, ...this.starts]
    starts.forEach((from, n) => {
      const to = starts[n + 1] ?? v.length
      const [low, high] = [[9, 9, 9], [-9, -9, -9]]
      for (let i = from; i < to; i += POINT_SIZE)
        for (let k = 0; k < 3; k++) {
          low[k] = Math.min(low[k], v[i + k])
          high[k] = Math.max(high[k], v[i + k])
        }
      const middle = [...low.map((l, k) => (l + high[k]) / 2), ((n + 1) * 0.618034) % 1]
      for (let i = from; i < to; i += POINT_SIZE) out.set(middle, (i / POINT_SIZE) * 4)
    })
    return out
  }

  triangle(a: Point, b: Point, c: Point) {
    this.numbers.add(a)
    this.numbers.add(b)
    this.numbers.add(c)
  }

  /** A curved patch, described by a point for each u and v between 0 and 1. */
  patch(nu: number, nv: number, at: (u: number, v: number) => Point) {
    let row = Array.from({ length: nu + 1 }, (_, i) => at(i / nu, 0))
    for (let j = 1; j <= nv; j++) {
      const next = Array.from({ length: nu + 1 }, (_, i) => at(i / nu, j / nv))
      for (let i = 0; i < nu; i++) {
        this.triangle(row[i], row[i + 1], next[i + 1])
        this.triangle(row[i], next[i + 1], next[i])
      }
      row = next
    }
  }

  /** A box with rounded edges: a rounded sphere, pulled apart. */
  box(c: Vec, w: number, h: number, d: number, r: number, look: Finish, kind?: number) {
    // Too small for anyone to see the rounding.
    if (Math.min(w, h, d) < 0.007) {
      for (let k = 0; k < 3; k++)
        for (const side of [-1, 1]) {
          const half = [w / 2, h / 2, d / 2]
          const n: Vec = [0, 0, 0]
          n[k] = side
          this.patch(1, 1, (u, v) => {
            const p: Vec = [c[0], c[1], c[2]]
            p[k] += side * half[k]
            p[(k + 1) % 3] += (u * 2 - 1) * half[(k + 1) % 3]
            p[(k + 2) % 3] += (v * 2 - 1) * half[(k + 2) % 3]
            return { p, n, finish: look, kind }
          })
        }
      return
    }
    const inner: Vec = [w / 2 - r, h / 2 - r, d / 2 - r]
    const steps = [0, 0.06, 0.12, 0.18, 0.25]
    const side = [...steps.map((s) => s), ...steps.map((s) => s + 0.25), ...steps.map((s) => s + 0.5), ...steps.map((s) => s + 0.75)]
    const lift = [0, 0.12, 0.25, 0.38, 0.5, 0.5, 0.62, 0.75, 0.88, 1]
    const at = (i: number, j: number): Point => {
      const quarter = Math.floor(i / 5) % 4
      const a = side[i % 20] * Math.PI * 2
      const b = lift[j] * Math.PI
      const n: Vec = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)]
      const corner: Vec = [quarter === 0 || quarter === 3 ? 1 : -1, j < 5 ? -1 : 1, quarter < 2 ? 1 : -1]
      return { p: n.map((v, k) => c[k] + corner[k] * inner[k] + v * r) as Vec, n, finish: look, kind }
    }
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 20; i++) {
        this.triangle(at(i, j), at(i + 1, j), at(i + 1, j + 1))
        this.triangle(at(i, j), at(i + 1, j + 1), at(i, j + 1))
      }
    for (const [j, y] of [[0, -1], [9, 1]]) {
      const n: Vec = [0, y, 0]
      const [p, q, s, t] = [0, 5, 10, 15].map((i) => ({ ...at(i, j), n }))
      this.triangle(p, q, s)
      this.triangle(p, s, t)
    }
  }

  /** A round tube between two points, tapering from r0 to r1. */
  tube(a: Vec, b: Vec, r0: number, r1: number, look: Finish, flow?: [number, number]) {
    const along = sub(b, a)
    const u = unit(cross(along, Math.abs(unit(along)[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
    const v = unit(cross(along, u))
    this.patch(Math.max(r0, r1) < 0.004 ? 8 : 26, flow ? 40 : 1, (s, t) => {
      const angle = s * Math.PI * 2
      const n = u.map((x, i) => x * Math.cos(angle) + v[i] * Math.sin(angle)) as Vec
      const r = r0 + (r1 - r0) * t
      return { p: a.map((x, i) => x + along[i] * t + n[i] * r) as Vec, n, finish: look, flow: flow && flow[0] + (flow[1] - flow[0]) * t }
    })
  }

  /** An upright cylinder with a softly rounded top. */
  column(c: Vec, r: number, height: number, look: Finish, round = r * 0.18) {
    const profile: [number, number, number][] = [[r, 0, 0], [r, -height + round, 0]]
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2)
      profile.push([r - round + Math.cos(a) * round, -height + round - Math.sin(a) * round, a])
    }
    profile.push([0, -height, Math.PI / 2])
    this.patch(48, profile.length - 1, (s, t) => {
      const [q, y, tilt] = profile[Math.round(t * (profile.length - 1))]
      const a = s * Math.PI * 2
      return { p: [c[0] + Math.cos(a) * q, c[1] + y, c[2] + Math.sin(a) * q], n: [Math.cos(a) * Math.cos(tilt), -Math.sin(tilt), Math.sin(a) * Math.cos(tilt)], finish: look }
    })
  }

  /** A coin or washer: flat faces, a rounded rim. Lies flat, centred on c. */
  disc(c: Vec, r: number, height: number, look: Finish, round = height * 0.3, detail = 30, hollow = 0) {
    const h = height / 2
    const profile: [number, number, number][] = [[hollow, -h, -Math.PI / 2], [r - round, -h, -Math.PI / 2], [r, -h + round, 0], [r, h - round, 0], [r - round, h, Math.PI / 2], [hollow, h, Math.PI / 2]]
    this.patch(detail, profile.length - 1, (s, t) => {
      const [q, y, tilt] = profile[Math.round(t * (profile.length - 1))]
      const a = s * Math.PI * 2
      return { p: [c[0] + Math.cos(a) * q, c[1] + y, c[2] + Math.sin(a) * q], n: [Math.cos(a) * Math.cos(tilt), Math.sin(tilt), Math.sin(a) * Math.cos(tilt)], finish: look }
    })
  }

  /** A gear lying flat, with a round hole. */
  gear(r: number, hole: number, teeth: number, height: number, look: Finish) {
    const depth = (r * 2.6) / teeth
    const outer = (u: number) => {
      const t = (u * teeth) % 1
      const rise = Math.min(1, Math.max(0, Math.min((t - 0.08) / 0.14, (0.72 - t) / 0.14)))
      return r - depth + depth * rise
    }
    const steps = teeth * 14
    const h = height / 2
    const at = (u: number, q: number, y: number, n: Vec): Point => ({ p: [Math.cos(u * Math.PI * 2) * q, y, Math.sin(u * Math.PI * 2) * q], n, finish: look })
    for (const side of [-1, 1]) this.patch(steps, 1, (u, v) => at(u, v ? outer(u) : hole, side * h, [0, side, 0]))
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i / steps, (i + 1) / steps]
      const [p, q] = [at(a, outer(a), 0, [0, 0, 0]).p, at(b, outer(b), 0, [0, 0, 0]).p]
      const n = unit([q[2] - p[2], 0, p[0] - q[0]])
      this.patch(1, 1, (u, v) => at(u ? b : a, outer(u ? b : a), v ? h : -h, n))
    }
    this.patch(40, 1, (u, v) => at(u, hole, v ? h : -h, [-Math.cos(u * Math.PI * 2), 0, -Math.sin(u * Math.PI * 2)]))
  }

  /** A wire along any path. */
  wire(path: (t: number) => Vec, r: number, look: Finish, steps: number, sides = 8) {
    this.patch(sides, steps, (s, t) => {
      const [a, b] = [path(t - 0.5 / steps), path(t + 0.5 / steps)]
      const along = unit(sub(b, a))
      const u = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
      const v = cross(along, u)
      const angle = s * Math.PI * 2
      const n = u.map((x, i) => x * Math.cos(angle) + v[i] * Math.sin(angle)) as Vec
      return { p: path(t).map((x, i) => x + n[i] * r) as Vec, n, finish: look }
    })
  }

  ellipsoid(c: Vec, r: Vec, look: Finish, detail = 36) {
    this.patch(detail, Math.round(detail / 2), (u, v) => {
      const [a, b] = [u * Math.PI * 2, v * Math.PI]
      const s: Vec = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)]
      return { p: s.map((x, i) => c[i] + x * r[i]) as Vec, n: unit(s.map((x, i) => x / r[i]) as Vec), finish: look }
    })
  }

  /** A lying ring. */
  ring(c: Vec, r: number, thick: number, look: Finish) {
    this.patch(96, 14, (u, v) => {
      const [a, b] = [u * Math.PI * 2, v * Math.PI * 2]
      const q = r + Math.cos(b) * thick
      return {
        p: [c[0] + Math.cos(a) * q, c[1] + Math.sin(b) * thick, c[2] + Math.sin(a) * q],
        n: [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)],
        finish: look,
      }
    })
  }

  /** A flat sheet from one corner along two edges. */
  sheet(a: Vec, b: Vec, d: Vec, look: Finish) {
    const [u, v] = [sub(b, a), sub(d, a)]
    const n = unit(cross(u, v))
    this.patch(1, 1, (s, t) => ({ p: a.map((x, i) => x + u[i] * s + v[i] * t) as Vec, n, finish: look }))
  }

  /** One slope of a gabled roof, with a little thickness. */
  extrudeRoof(x: number, half: number, eave: number, top: number, z: number, reach: number, look: Finish) {
    const thick = 0.007
    const n = unit([0, -Math.abs(reach), Math.sign(reach) * (top - eave) * -1])
    const lift = (p: Vec): Vec => [p[0], p[1] + n[1] * thick, p[2] + n[2] * thick]
    const [a, b, c, d]: Vec[] = [[x - half, eave, z + reach], [x + half, eave, z + reach], [x + half, top, z], [x - half, top, z]]
    this.sheet(lift(a), lift(b), lift(d), look)
    this.sheet(a, b, d, look)
    this.sheet(a, b, lift(a), look)
    this.sheet(b, c, lift(b), look)
    this.sheet(a, d, lift(a), look)
  }

  /** Cuts a flat outline out of solid material, with rounded edges. */
  extrude(outline: [number, number][], depth: number, r: number, look: Finish, kind = 0) {
    const n = outline.length
    let area = 0
    outline.forEach(([x, y], i) => { const [p, q] = outline[(i + 1) % n]; area += x * q - p * y })
    const turn = area > 0 ? 1 : -1
    const edges = outline.map(([x, y], i): Vec => {
      const [p, q] = outline[(i + 1) % n]
      return unit([(q - y) * turn, -(p - x) * turn, 0])
    })
    const isSoft = edges.map((e, i) => { const b = edges[(i + n - 1) % n]; return e[0] * b[0] + e[1] * b[1] > 0.8 })
    const joint = edges.map((e, i): Vec => { const b = edges[(i + n - 1) % n]; return unit([e[0] + b[0], e[1] + b[1], 0]) })
    // Move each corner inwards so that both of its edges move by the same amount.
    const inset = (i: number, by: number): [number, number] => {
      const m = joint[i]
      const stretch = Math.max(0.35, m[0] * edges[i][0] + m[1] * edges[i][1])
      return [outline[i][0] - (m[0] * by) / stretch, outline[i][1] - (m[1] * by) / stretch]
    }
    const profile: [number, number, number][] = [] // inset, z, angle
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); profile.push([r - r * Math.sin(a), depth / 2 - r + r * Math.cos(a), a]) }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + (i / 6) * (Math.PI / 2); profile.push([r - r * Math.sin(a), -depth / 2 + r + r * Math.cos(a), a]) }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ends = [isSoft[i] ? joint[i] : edges[i], isSoft[j] ? joint[j] : edges[i]]
      this.patch(1, profile.length - 1, (u, v) => {
        const [by, z, a] = profile[Math.round(v * (profile.length - 1))]
        const [x, y] = inset(u < 0.5 ? i : j, by)
        const e = ends[u < 0.5 ? 0 : 1]
        return { p: [x, y, z], n: [e[0] * Math.sin(a), e[1] * Math.sin(a), Math.cos(a)], finish: look, kind }
      })
    }
    const face = outline.map((_, i) => inset(i, r))
    for (const [a, b, c] of cutIntoTriangles(face, turn))
      for (const side of [1, -1]) {
        const corner = (i: number): Point => ({ p: [face[i][0], face[i][1], (side * depth) / 2], n: [0, 0, side], finish: look, kind })
        this.triangle(corner(a), corner(b), corner(c))
      }
  }

  /** Spreads grains evenly over every surface, in a shuffled order. */
  grains(count: number): Float32Array {
    let seed = 9
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const data = new Float32Array(count * POINT_SIZE)
    const order = Uint32Array.from({ length: count }, (_, i) => i)
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      const swap = order[i]
      order[i] = order[j]
      order[j] = swap
    }
    let index = 0
    for (const { share, at } of this.loose)
      for (let k = Math.round(share * count); k > 0 && index < count; k--) data.set(pack(at(random)), order[index++] * POINT_SIZE)

    const v = this.vertices
    const step = POINT_SIZE * 3
    const triangles = v.length / step
    const sums = new Float64Array(triangles)
    let total = 0
    for (let i = 0; i < triangles; i++) {
      const o = i * step
      const [ex, ey, ez] = [v[o + 12] - v[o], v[o + 13] - v[o + 1], v[o + 14] - v[o + 2]]
      const [fx, fy, fz] = [v[o + 24] - v[o], v[o + 25] - v[o + 1], v[o + 26] - v[o + 2]]
      sums[i] = total += Math.sqrt((ey * fz - ez * fy) ** 2 + (ez * fx - ex * fz) ** 2 + (ex * fy - ey * fx) ** 2)
    }
    const left = count - index
    for (let k = 0, i = 0; k < left; k++) {
      const goal = ((k + random()) / left) * total
      while (i < triangles - 1 && sums[i] < goal) i++
      const root = Math.sqrt(random())
      const second = root * (1 - random())
      const third = root - second
      const o = i * step
      const to = order[index++] * POINT_SIZE
      for (let m = 0; m < POINT_SIZE; m++) data[to + m] = v[o + m] * (1 - root) + v[o + 12 + m] * second + v[o + 24 + m] * third
      data[to + 7] = v[o + 7]
    }
    return data
  }
}

/** Ear clipping: enough for the simple outlines of the logo. */
function cutIntoTriangles(points: [number, number][], turn: number) {
  const left = points.map((_, i) => i)
  const out: [number, number, number][] = []
  const area = (a: number, b: number, c: number) =>
    ((points[b][0] - points[a][0]) * (points[c][1] - points[a][1]) - (points[b][1] - points[a][1]) * (points[c][0] - points[a][0])) * turn
  let guard = left.length ** 2
  while (left.length > 3 && guard-- > 0) {
    for (let i = 0; i < left.length; i++) {
      const [a, b, c] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]]
      if (area(a, b, c) <= 0) continue
      if (left.some((p) => p !== a && p !== b && p !== c && area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0)) continue
      out.push([a, b, c])
      left.splice(i, 1)
      break
    }
  }
  if (left.length === 3) out.push([left[0], left[1], left[2]])
  return out
}

/** Turns the drawing commands used in the logo (M C L H V Z) into points. */
export function outlineOf(path: string): [number, number][] {
  const points: [number, number][] = []
  let [x, y] = [0, 0]
  const add = (nx: number, ny: number) => {
    if (!points.length || Math.hypot(nx - x, ny - y) > 0.5) points.push([nx, ny])
    x = nx
    y = ny
  }
  for (const [, command, rest] of path.matchAll(/([MCLHVZ])([^MCLHVZ]*)/g)) {
    const v = (rest.match(/-?[\d.]+/g) ?? []).map(Number)
    if (command === 'H') v.forEach((n) => add(n, y))
    else if (command === 'V') v.forEach((n) => add(x, n))
    else if (command === 'M' || command === 'L') for (let i = 0; i < v.length; i += 2) add(v[i], v[i + 1])
    else if (command === 'C')
      for (let i = 0; i < v.length; i += 6) {
        const [sx, sy] = [x, y]
        for (let k = 1; k <= 12; k++) {
          const t = k / 12
          const m = 1 - t
          const mix = (a: number, b: number, c: number, d: number) => m ** 3 * a + 3 * m * m * t * b + 3 * m * t * t * c + t ** 3 * d
          add(mix(sx, v[i], v[i + 2], v[i + 4]), mix(sy, v[i + 1], v[i + 3], v[i + 5]))
        }
      }
  }
  const [first, last] = [points[0], points[points.length - 1]]
  if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.5) points.pop()
  return tidy(points)
}

/** Keeps every sharp corner, and leaves room around it for the rounded edge. */
function tidy(points: [number, number][]) {
  const n = points.length
  const isCorner = points.map(([x, y], i) => {
    const [a, b] = [points[(i + n - 1) % n], points[(i + 1) % n]]
    const turn = Math.atan2(b[1] - y, b[0] - x) - Math.atan2(y - a[1], x - a[0])
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.4
  })
  const corners = points.filter((_, i) => isCorner[i])
  const kept: [number, number][] = []
  points.forEach((p, i) => {
    const last = kept[kept.length - 1]
    const isClear = corners.every((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) > 24)
    if (isCorner[i] || (isClear && (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 7))) kept.push(p)
  })
  return kept
}
