import { isPhone, PHONE_DETAIL } from './attach'
import { setDetail } from './shape'
import { ORBITS, orrery } from './formations'
import { createRenderer, WHOLE } from './renderer'
import type { Act } from './renderer'
import { aroundX, aroundY, multiply } from './turns'
import type { Matrix } from './turns'

/** Runs the orrery: turns its gears and arms, and keeps the labels beside the projects. */

const [STAND, DIAL, STAR, PINION, ARMS] = [0, 1, 2, 3, 4]
/** Full turns per minute for each arm, and where each one starts. */
const SPEEDS = [2.1, 1.35, 0.85]
const STARTS = [3.35, 0.1, 2.05]

export function startMachine(canvas: HTMLCanvasElement, area: HTMLElement, labels: HTMLElement[], isStill: boolean, onTooSlow: () => void) {
  setDetail(isPhone() ? PHONE_DETAIL : 1)
  const renderer = createRenderer(canvas)
  if (!renderer) return null
  orrery().forEach((part, i) => renderer.load(i, part))

  let width = 0
  let height = 0
  let frame = 0
  let last = 0
  let slowness = 16
  let sharpness = 2
  let run = 0 // seconds of clockwork, which a drag can wind on or back
  let speed = 1
  let isVisible = true
  let drag: { id: number; x: number; at: number; isMoving: boolean } | null = null
  const lean = { x: 0, y: 0, toX: 0, toY: 0 }

  const draw = (time: number) => {
    // Beside the text there is more room on the right than on the left.
    const isBeside = window.innerWidth > 860
    const scale = Math.min(width * (isBeside ? 0.74 : 0.8), height * 1.2)
    const [x, y] = [width * (isBeside ? 0.565 : 0.5), height * 0.49]
    const view = multiply(aroundX(0.44 + lean.y * 0.22), aroundY(lean.x * 0.5))
    const put = (index: number, local: number[], turn: Matrix, size = 1): Act => {
      const [a, b, c] = [0, 1, 2].map((r) => (view[r * 3] * local[0] + view[r * 3 + 1] * local[1] + view[r * 3 + 2] * local[2]) * scale)
      return { index, style: WHOLE, clock: 1, pose: { x: x + a, y: y + b, z: c, scale: scale * size, m: multiply(view, turn) } }
    }
    const acts = [
      put(STAND, [0, 0, 0], aroundY(0)),
      put(DIAL, [0, 0, 0], aroundY(0)),
      put(STAR, [0, -0.215, 0], aroundY(time * 0.25)),
    ]
    ORBITS.forEach(({ radius, height: level, size }, i) => {
      const angle = STARTS[i] + (run * SPEEDS[i] * Math.PI * 2) / 60
      acts.push(put(ARMS + i * 2, [0, 0, 0], aroundY(-angle)))
      // The projects always face the visitor, however far round they are.
      const lift = i === 2 ? 0.055 + size * 0.13 : 0.055
      const at = [Math.cos(angle) * radius, level - lift, Math.sin(angle) * radius]
      const project = put(ARMS + i * 2 + 1, at, aroundY(i === 2 ? 0.5 : -0.35), size)
      acts.push(project)
      const { pose } = project
      const near = 1700 / (1700 - (pose.z ?? 0))
      const label = labels[i]
      if (label) {
        const down = (i === 2 ? 0.085 : 0.06) * scale
        const half = label.offsetWidth / 2 + 8
        // Names fade while their project passes behind the star.
        label.style.opacity = String(Math.max(0, Math.min(1, (pose.z ?? 0) / (scale * 0.08) + 2)))
        const across = width / 2 + (pose.x - width / 2) * near
        label.style.transform = `translate(${Math.max(half, Math.min(width - half, across))}px, ${height / 2 + (pose.y + down - height / 2) * near}px) translateX(-50%)`
      }
      // A small gear on its own shaft meshes with each arm's gear.
      const [big, small] = [0.05 + i * 0.016, 0.034]
      const where = 0.9 + i * 2.1
      const reach = big + small - 0.006
      acts.push(put(PINION, [Math.cos(where) * reach, level, Math.sin(where) * reach], aroundY((angle * ORBITS[i].teeth) / 12)))
    })
    renderer.draw({ acts, time, open: 0, pointer: [0, 0, 0, 1], words: new Float32Array(0), wordCount: 0 })
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (last) slowness += (Math.min(now - last, 250) - slowness) * 0.03
    if (slowness > 100) return onTooSlow()
    if (slowness > 36 && sharpness > 1) {
      sharpness = 1
      resize()
    }
    const dt = Math.min((now - (last || now)) / 1000, 0.05)
    last = now
    // After a push it keeps spinning, then settles back to its own pace.
    if (!drag?.isMoving) {
      speed += (1 - speed) * (1 - Math.exp(-dt * 1.3))
      run += dt * speed
    }
    lean.x += (lean.toX - lean.x) * (1 - Math.exp(-dt * 4))
    lean.y += (lean.toY - lean.y) * (1 - Math.exp(-dt * 4))
    draw(now / 1000)
  }
  const resize = () => {
    if (!canvas.clientWidth) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.resize(width, height, Math.min(window.devicePixelRatio || 1, sharpness))
    draw(last / 1000)
  }
  const resume = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (!isStill && isVisible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  const onDown = (event: PointerEvent) => {
    if (event.button || isStill) return
    // A finger may only be scrolling past, so wait until it moves sideways.
    const isMoving = event.pointerType !== 'touch'
    drag = { id: event.pointerId, x: event.clientX, at: event.timeStamp, isMoving }
    if (!isMoving) return
    speed = 0
    area.setPointerCapture(event.pointerId)
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') {
      const box = area.getBoundingClientRect()
      lean.toX = (event.clientX - box.left) / box.width - 0.5
      lean.toY = (event.clientY - box.top) / box.height - 0.5
    }
    if (drag?.id !== event.pointerId) return
    if (!drag.isMoving) {
      if (Math.abs(event.clientX - drag.x) < 8) return
      speed = 0
      drag = { ...drag, x: event.clientX, at: event.timeStamp, isMoving: true }
    }
    // Pulling to the right brings the front of the machine to the right.
    const wound = ((drag.x - event.clientX) / width) * 30
    const seconds = Math.max(0.008, (event.timeStamp - drag.at) / 1000)
    run += wound
    speed = speed * 0.6 + Math.max(-45, Math.min(45, wound / seconds)) * 0.4
    drag = { ...drag, x: event.clientX, at: event.timeStamp }
  }
  const onUp = (event: PointerEvent) => {
    if (drag?.id === event.pointerId) drag = null
  }
  const onLeave = () => { lean.toX = lean.toY = 0 }

  const sizes = new ResizeObserver(resize)
  const sight = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    resume()
  })
  resize()
  sizes.observe(canvas)
  sight.observe(canvas)
  area.addEventListener('pointerdown', onDown)
  area.addEventListener('pointermove', onMove, { passive: true })
  area.addEventListener('pointerup', onUp)
  area.addEventListener('pointercancel', onUp)
  area.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', resume)

  return () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    sight.disconnect()
    area.removeEventListener('pointerdown', onDown)
    area.removeEventListener('pointermove', onMove)
    area.removeEventListener('pointerup', onUp)
    area.removeEventListener('pointercancel', onUp)
    area.removeEventListener('pointerleave', onLeave)
    document.removeEventListener('visibilitychange', resume)
    renderer.destroy()
  }
}
