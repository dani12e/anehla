import { createRenderer, EYE, STRIDE } from './renderer'
import { drone, gemini, letterA, plan, solarGrid } from './formations'
import type { Block, Formation } from './formations'

/**
 * One set of blocks builds every drawing on the page.
 *
 * Each drawing has a slot in the page, marked with data-slot. The blocks sit in
 * the slot nearest the middle of the screen and, as the page scrolls, leave it
 * to build the next one. Slots are ordinary elements, so layout stays in CSS.
 */

const INTRO_MS = 3000
/** Blocks in flight shrink away this close to anything people read. */
const CLEARANCE = 46
const READABLE = '.home h1, .home h2, .home h3, .home p, .home .btn, .home .text-link, .home-approach svg, .waitlist-form'
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v: number) => v * v * v * (v * (v * 6 - 15) + 10)

/** Repeatable random numbers, so that every visit looks composed. */
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

type Quat = [number, number, number, number]
const multiply = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]
const about = (axis: 0 | 1 | 2, angle: number): Quat => {
  const q: Quat = [0, 0, 0, Math.cos(angle / 2)]
  q[axis] = Math.sin(angle / 2)
  return q
}

interface Pose { x: number; y: number; scale: number; q: Quat; m: number[]; time: number; formation: Formation }

function rotation([x, y, z, w]: Quat) {
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
  ]
}

/** Sends every point to the pose's floor, along the light. */
function shadowMatrix({ x, y, scale, m, formation }: Pose) {
  const n = [m[1], m[4], m[7]] // the floor's normal: local y, on the page
  const floor = formation.floor! * scale
  const point = [x + n[0] * floor, y + n[1] * floor, n[2] * floor]
  const light = [0.42 * m[0] + n[0] - 0.5 * m[2], 0.42 * m[3] + n[1] - 0.5 * m[5], 0.42 * m[6] + n[2] - 0.5 * m[8]]
  const along = n[0] * light[0] + n[1] * light[1] + n[2] * light[2]
  const d = n[0] * point[0] + n[1] * point[1] + n[2] * point[2]
  const out = new Float32Array(16)
  for (let column = 0; column < 3; column++)
    for (let row = 0; row < 3; row++) out[column * 4 + row] = (row === column ? 1 : 0) - (light[row] * n[column]) / along
  for (let row = 0; row < 3; row++) out[12 + row] = (light[row] * d) / along
  out[15] = 1
  return out
}

export function startStage(canvas: HTMLCanvasElement, root: HTMLElement, onTooSlow: () => void) {
  const slots = [...root.querySelectorAll<HTMLElement>('[data-slot]')]
  const readable = [...root.querySelectorAll<HTMLElement>(READABLE)]
  const small = window.innerWidth < 700
  const count = small ? 2700 : 3600
  const renderer = createRenderer(canvas, count)
  if (!renderer || !slots.length) return null

  const rand = random(7)
  const seeds = Array.from({ length: count }, () => [rand(), rand(), rand(), rand()])
  let width = 0
  let offset = 0 // the canvas starts below the fixed header
  let height = 0
  let formations: Formation[] = []

  const build = (slot: HTMLElement): Formation => {
    switch (slot.dataset.slot) {
      case 'a': return letterA(small ? 3 : 4)
      case 'plan': {
        const box = slot.getBoundingClientRect()
        const paths = [...slot.querySelectorAll<SVGPathElement>('[data-curve]')]
        const points = paths.flatMap((path) => {
          const length = path.getTotalLength()
          return Array.from({ length: 101 }, (_, i) => path.getPointAtLength((length * i) / 100))
        })
        return plan(box.height / box.width, small ? 36 : 66, (x) => {
          const next = points.findIndex((p) => p.x >= x * 100)
          return points[next < 0 ? points.length - 1 : next].y / 100
        })
      }
      case 'solar': return solarGrid()
      case 'drone': return drone()
      default: return gemini()
    }
  }

  /** Gives every formation the same number of blocks, in a loosely matching order. */
  const fit = (formation: Formation): Formation => {
    const order = random(11)
    const blocks = formation.blocks
      .map((block) => ({ block, key: block.p[0] + order() * 0.22 }))
      .sort((a, b) => a.key - b.key)
      .map(({ block }) => block)
    const spread: Block[] = Array.from({ length: count }, (_, i) => {
      const at = (i * blocks.length) / count
      const block = blocks[Math.floor(at)]
      const isSpare = blocks.length < count && i > 0 && Math.floor(((i - 1) * blocks.length) / count) === Math.floor(at)
      return isSpare ? { ...block, s: [0, 0, 0] as Block['s'] } : block
    })
    return { ...formation, blocks: spread }
  }

  const turns: Quat[][] = []
  let sharpness = small ? 1.75 : 2
  let slowness = 16 // running average, in milliseconds per frame
  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    offset = canvas.getBoundingClientRect().top
    renderer.resize(width, height, Math.min(window.devicePixelRatio || 1, sharpness))
  }
  let builtFor = 0
  const rebuild = () => {
    // The width is 0 for a moment when the visitor leaves for another page.
    if (!root.clientWidth || builtFor === root.clientWidth) return
    builtFor = root.clientWidth
    formations = slots.map((slot) => fit(build(slot)))
    formations.forEach((f, i) => {
      turns[i] = f.blocks.map((b) => multiply(about(2, b.rz ?? 0), about(0, b.rx ?? 0)))
    })
  }

  const pointer = { x: -9999, y: -9999, force: 0, target: 0, tiltX: 0, tiltY: 0 }
  const push = new Float32Array(count * 3)
  const speed = new Float32Array(count * 3)
  let progress = 0
  let first = 0
  let last = 0
  let frame = 0
  let wasIdle = false

  const pose = (i: number, time: number): Pose => {
    const box = slots[i].getBoundingClientRect()
    const formation = formations[i]
    const yaw = formation.yaw + (Math.sin(time * 0.45) * 0.09 + pointer.tiltX * 0.38) * formation.sway
    const pitch = formation.pitch + (Math.cos(time * 0.38) * 0.03 + pointer.tiltY * 0.2) * formation.sway
    const q = multiply(about(0, -pitch), about(1, yaw))
    const hover = (formation.hover ?? 0) * Math.sin(time * 1.6) * box.width
    return { x: box.left + box.width / 2, y: box.top - offset + box.height / 2 + hover, scale: box.width, q, m: rotation(q), time, formation }
  }

  // Where one block of a pose is on the page.
  const spot = [0, 0, 0]
  const locate = (to: Pose, block: Block) => {
    let [px, , pz] = block.p
    const py = block.p[1]
    if (block.spin) {
      const a = to.time * 9
      const dx = px - block.spin[0]
      const dz = pz - block.spin[1]
      px = block.spin[0] + dx * Math.cos(a) - dz * Math.sin(a)
      pz = block.spin[1] + dx * Math.sin(a) + dz * Math.cos(a)
    }
    const { m, scale } = to
    spot[0] = to.x + (m[0] * px + m[1] * py + m[2] * pz) * scale
    spot[1] = to.y + (m[3] * px + m[4] * py + m[5] * pz) * scale
    spot[2] = (m[6] * px + m[7] * py + m[8] * pz) * scale
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (!first) first = last = now
    // Keep it smooth: drop to fewer pixels first, then to the flat drawings.
    if (now > last) slowness += (Math.min(now - last, 250) - slowness) * 0.03
    if (slowness > 100) return onTooSlow()
    if (slowness > 30 && sharpness > 1) {
      sharpness = 1
      resize()
    }
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const time = (now - first) / 1000
    const intro = clamp((now - first) / INTRO_MS)

    // How far along the slots the page is: 1.5 is halfway from the second to the third.
    const centres = slots.map((slot) => {
      const box = slot.getBoundingClientRect()
      return box.top - offset + box.height / 2
    })
    let target = 0
    for (let i = 0; i < slots.length - 1; i++) {
      const leave = centres[i] - height * 0.3
      const arrive = centres[i + 1] - height * 0.68
      if (leave < 0) target = i + clamp(-leave / Math.max(1, arrive - leave))
    }
    progress += (target - progress) * (1 - Math.exp(-dt * 9))
    if (Math.abs(target - progress) < 0.0005) progress = target

    const lastBox = slots[slots.length - 1].getBoundingClientRect()
    if (lastBox.bottom < -120) {
      if (!wasIdle) renderer.clear()
      wasIdle = true
      return
    }
    wasIdle = false

    pointer.force += (pointer.target - pointer.force) * (1 - Math.exp(-dt * 7))
    const from = Math.min(Math.floor(progress), slots.length - 1)
    const to = Math.min(from + 1, slots.length - 1)
    const travel = progress - from
    const a = pose(from, time)
    const b = to === from ? a : pose(to, time)
    const turnA = turns[from]
    const turnB = turns[to]
    const data = renderer.instances
    const isMoving = travel > 0 || intro < 1
    const words = !isMoving ? [] : readable
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.bottom > -CLEARANCE && box.top < height + offset + CLEARANCE)
    const reach = small ? 70 : 120
    const stiffness = 90
    const damping = Math.exp(-dt * 7)

    for (let i = 0; i < count; i++) {
      const [r0, r1, r2, r3] = seeds[i]
      const blockA = a.formation.blocks[i]
      const blockB = b.formation.blocks[i]
      const t = smooth(clamp(travel * 1.45 - r0 * 0.45))
      const air = Math.sin(t * Math.PI) // 0 at rest, 1 in mid-flight

      locate(a, blockA)
      let x = spot[0]
      let y = spot[1]
      let z = spot[2]
      if (t > 0) {
        locate(b, blockB)
        x += (spot[0] - x) * t + (r1 - 0.5) * air * width * 0.24
        y += (spot[1] - y) * t + (r2 - 0.5) * air * height * 0.22
        z += (spot[2] - z) * t + (r3 - 0.35) * air * 420
      }

      const qa = turnA[i]
      const qb = turnB[i]
      let q = multiply(a.q, qa)
      if (t > 0) {
        const other = multiply(b.q, qb)
        const sign = q[0] * other[0] + q[1] * other[1] + q[2] * other[2] + q[3] * other[3] < 0 ? -1 : 1
        for (let k = 0; k < 4; k++) q[k] += (other[k] * sign - q[k]) * t
      }
      let tumble = air
      let grow = 1

      // Opening: blocks start scattered, then build the A from the base up.
      if (intro < 1) {
        const order = clamp(0.5 - blockA.p[1] * 1.1)
        const settle = smooth(clamp((intro - 0.1 - order * 0.38 - r0 * 0.12) / 0.4))
        const drift = 1 - settle
        const sx = width * (0.32 + r1 * 0.78)
        const sy = height * (r2 * 1.1 - 0.05)
        x += (sx - x) * drift + Math.sin(time * 1.4 + r3 * 6) * 14 * drift
        y += (sy - y) * drift + Math.cos(time * 1.2 + r0 * 6) * 14 * drift
        z += ((r3 - 0.6) * 900 - z) * drift
        tumble = Math.max(tumble, drift)
        grow = clamp(intro * 9)
      }

      // The cursor pushes blocks aside; a spring brings them back.
      const k = i * 3
      const dx = x + push[k] - pointer.x
      const dy = y + push[k + 1] - pointer.y
      const distance = Math.hypot(dx, dy)
      if (pointer.force > 0.02 && distance < reach) {
        const strength = (1 - distance / reach) ** 2 * pointer.force * 9000 * dt
        const unit = strength / (distance + 4)
        speed[k] += dx * unit * (0.5 + r1)
        speed[k + 1] += dy * unit * (0.5 + r2)
        speed[k + 2] += strength * (0.4 + r3)
      }
      let loose = 0
      for (let axis = 0; axis < 3; axis++) {
        speed[k + axis] = (speed[k + axis] - push[k + axis] * stiffness * dt) * damping
        push[k + axis] += speed[k + axis] * dt
        loose += Math.abs(push[k + axis])
      }
      x += push[k]
      y += push[k + 1]
      z += push[k + 2]
      tumble = Math.min(1, tumble + loose / 90)

      if (tumble > 0.001) {
        const spinQ = multiply(about(0, tumble * (r1 - 0.5) * 9 + tumble * time * (r2 - 0.5)), about(1, tumble * (r3 - 0.5) * 9))
        q = multiply(spinQ, q)
      }
      const length = Math.hypot(q[0], q[1], q[2], q[3]) || 1

      let clear = 1
      if (tumble > 0.02 && words.length) {
        const depth = EYE / (EYE - z)
        const px = width / 2 + (x - width / 2) * depth
        const py = height / 2 + (y - height / 2) * depth + offset
        for (const box of words) {
          const gapX = Math.max(box.left - px, px - box.right, 0)
          const gapY = Math.max(box.top - py, py - box.bottom, 0)
          clear = Math.min(clear, Math.hypot(gapX, gapY) / CLEARANCE)
        }
        clear = 1 - (1 - clear) * Math.min(1, tumble * 4)
      }
      const shrink = (1 - air * 0.45) * grow * clear
      const o = i * STRIDE
      data[o] = x
      data[o + 1] = y
      data[o + 2] = z
      data[o + 4] = (blockA.s[0] * a.scale * (1 - t) + blockB.s[0] * b.scale * t) * shrink
      data[o + 5] = (blockA.s[1] * a.scale * (1 - t) + blockB.s[1] * b.scale * t) * shrink
      data[o + 6] = (blockA.s[2] * a.scale * (1 - t) + blockB.s[2] * b.scale * t) * shrink
      data[o + 7] = q[0] / length
      data[o + 8] = q[1] / length
      data[o + 9] = q[2] / length
      data[o + 10] = q[3] / length
      const nearest = t < 0.5 ? blockA : blockB
      const pulse = nearest.flow === undefined ? 0 : clamp(1 - Math.abs(((time * 0.42) % 1.2) - nearest.flow) * 11)
      const tone = 0.95 + r3 * 0.1
      for (let c = 0; c < 3; c++) {
        const base = (blockA.c[c] + (blockB.c[c] - blockA.c[c]) * t) * tone
        data[o + 11 + c] = base + ([0.96, 0.7, 0.24][c] - base) * pulse
      }
      if (pulse > 0) for (let s = 4; s < 7; s++) data[o + s] *= 1 + pulse * 1.1
    }

    const resting = travel < 0.5 ? a : b
    const settled = resting.formation.floor === undefined ? 0 : clamp(1 - Math.min(travel, 1 - travel) * 5) * clamp((intro - 0.7) / 0.3)
    renderer.draw(settled > 0 ? { matrix: shadowMatrix(resting), alpha: settled * 0.13 } : null)
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    pointer.x = event.clientX
    pointer.y = event.clientY - offset
    pointer.target = 1
    pointer.tiltX = event.clientX / width - 0.5
    pointer.tiltY = event.clientY / height - 0.5
  }
  const onTap = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return
    pointer.x = event.clientX
    pointer.y = event.clientY - offset
    pointer.force = 1
    pointer.target = 0
  }
  const onLeave = () => { pointer.target = 0 }
  const onVisibility = () => {
    cancelAnimationFrame(frame)
    if (!document.hidden) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  const observer = new ResizeObserver(() => { resize(); rebuild() })

  resize()
  rebuild()
  observer.observe(root)
  observer.observe(canvas)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onTap, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onTap)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    document.removeEventListener('visibilitychange', onVisibility)
    renderer.destroy()
  }
}
