import { createRenderer, MAX_WORDS } from './renderer'
import type { Pose } from './renderer'
import { components, drone, gemini, letterA, OPENING, plan, solarGrid } from './formations'
import type { Formation } from './formations'

/**
 * One material forms every drawing on the page: solid at rest, fine grains in motion.
 *
 * Each drawing has a slot in the page, marked with data-slot. It rests
 * in the slot nearest the middle of the screen and, as the page scrolls, flows
 * on to form the next one. The solar grid and the drone instead trade solid
 * pieces: panels let go, components drift past, the aircraft is put together. Slots are ordinary elements, so layout stays in CSS.
 */

const INTRO_MS = 2900
/** Once formed, the logo opens into its three parts. */
const OPEN_MS = 900
/** Grains in flight fade away close to anything people read. */
const READABLE = '.home h1, .home h2, .home h3, .home p, .home .btn, .home .text-link, .home-approach svg, .waitlist-form'
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** Turn around y, then tilt around x. */
function rotation(yaw: number, pitch: number) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  return [cy, 0, sy, -sp * sy, cp, sp * cy, -cp * sy, -sp, cp * cy]
}

export function startStage(canvas: HTMLCanvasElement, root: HTMLElement, onTooSlow: () => void) {
  const slots = [...root.querySelectorAll<HTMLElement>('[data-slot]')]
  const readable = [...root.querySelectorAll<HTMLElement>(READABLE)]
  const small = window.innerWidth < 700
  const count = small ? 26000 : 60000
  const renderer = createRenderer(canvas, count)
  if (!renderer || !slots.length) return null

  let width = 0
  let height = 0
  let offset = 0 // the canvas starts below the header
  let sharpness = small ? 1.75 : 2
  let slowness = 16 // running average, in milliseconds per frame
  const formations: (Formation | undefined)[] = []
  const solarAt = slots.findIndex((slot) => slot.dataset.slot === 'solar')
  const kit = slots.length // the loose components are kept after the slots' own forms
  const logo = slots[0].querySelector('svg')

  const build = (slot: HTMLElement): Formation => {
    switch (slot.dataset.slot) {
      case 'a': return letterA(count)
      case 'plan': {
        const box = slot.getBoundingClientRect()
        const points = [...slot.querySelectorAll<SVGPathElement>('[data-curve]')].flatMap((path) => {
          const length = path.getTotalLength()
          return Array.from({ length: 121 }, (_, i) => path.getPointAtLength((length * i) / 120))
        })
        const heights = Float32Array.from({ length: 401 }, (_, i) => {
          const next = Math.max(1, points.findIndex((p) => p.x >= i / 4))
          const [a, b] = [points[next - 1], points[next]]
          return (a.y + (b.y - a.y) * clamp((i / 4 - a.x) / (b.x - a.x || 1))) / 100
        })
        return plan(count, box.height / box.width, (x) => {
          const i = Math.min(399, Math.floor(x * 400))
          return heights[i] + (heights[i + 1] - heights[i]) * (x * 400 - i)
        })
      }
      case 'solar': return solarGrid(count)
      case 'drone': return drone(count)
      default: return gemini(count)
    }
  }
  const ready = (i: number): Formation => {
    let formation = formations[i]
    if (!formation) {
      formation = formations[i] = build(slots[i])
      renderer.load(i, formation)
    }
    return formation
  }

  const resize = () => {
    // The size is 0 for a moment when the visitor leaves for another page.
    if (!canvas.clientWidth) return
    if (canvas.clientWidth !== width) {
      const planAt = slots.findIndex((slot) => slot.dataset.slot === 'plan')
      formations[planAt] = undefined // its shape follows the slot's
    }
    width = canvas.clientWidth
    height = canvas.clientHeight
    offset = canvas.getBoundingClientRect().top
    renderer.resize(width, height, Math.min(window.devicePixelRatio || 1, sharpness))
  }

  const pointer = { x: -9999, y: -9999, toX: 0, toY: 0, force: 0, target: 0, tiltX: 0, tiltY: 0 }
  const words = new Float32Array(MAX_WORDS * 4)
  let progress = 0
  let first = 0
  let last = 0
  let frame = 0
  let warmed = 0
  let wasIdle = false

  const readyKit = () => {
    if (!formations[kit]) renderer.load(kit, (formations[kit] = components()))
    return kit
  }

  const pose = (i: number, time: number): Pose => {
    const box = slots[i].getBoundingClientRect()
    const formation = ready(i)
    const yaw = formation.yaw + (Math.sin(time * 0.45) * 0.1 + pointer.tiltX * 0.42) * formation.sway
    const pitch = formation.pitch + (Math.cos(time * 0.38) * 0.03 + pointer.tiltY * 0.2) * formation.sway
    const hover = (formation.hover ?? 0) * Math.sin(time * 1.6) * box.width
    return { x: box.left + box.width * (0.5 + (formation.shift ?? 0)), y: box.top - offset + box.height / 2 + hover, scale: box.width, m: rotation(yaw, pitch) }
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

    // Shape the later drawings once the opening is over, one at a time.
    if (now - first > INTRO_MS + OPEN_MS + warmed * 150 && warmed <= slots.length) {
      if (warmed < slots.length) ready(warmed)
      else readyKit()
      warmed++
    }
    // The flat logo already knows when to close: it follows the scroll.
    const opened = clamp((now - first - INTRO_MS) / OPEN_MS)
    const open = (1 - (1 - opened) ** 3) * Number(logo?.style.getPropertyValue('--open') || 1)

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
    progress += (target - progress) * (1 - Math.exp(-dt * 8))
    if (Math.abs(target - progress) < 0.0005) progress = target

    if (slots[slots.length - 1].getBoundingClientRect().bottom < -160) {
      if (!wasIdle) renderer.clear()
      wasIdle = true
      return
    }
    wasIdle = false

    pointer.force += (pointer.target - pointer.force) * (1 - Math.exp(-dt * (pointer.target ? 5 : 2.2)))
    pointer.x += (pointer.toX - pointer.x) * (1 - Math.exp(-dt * 11))
    pointer.y += (pointer.toY - pointer.y) * (1 - Math.exp(-dt * 11))

    const from = Math.min(Math.floor(progress), slots.length - 1)
    const to = Math.min(from + 1, slots.length - 1)
    const travel = progress - from
    const poseA = pose(from, time)
    const poseB = to === from || (travel === 0 && !formations[to]) ? poseA : pose(to, time)

    let wordCount = 0
    if (travel > 0 || intro < 1 || pointer.force > 0.02)
      for (const element of readable) {
        const box = element.getBoundingClientRect()
        if (box.bottom < offset - 46 || box.top > height + offset + 46 || wordCount === MAX_WORDS) continue
        words.set([box.left, box.top - offset, box.right, box.bottom - offset], wordCount++ * 4)
      }

    const isPieces = from === solarAt && travel > 0 && to !== from
    const resting = travel < 0.5 ? from : to
    const { floor, blur = 0.046 } = ready(resting)
    const settled = floor === undefined ? 0 : clamp(1 - Math.min(travel, 1 - travel) * 5) * clamp((intro - 0.75) / 0.25)
    renderer.draw({
      open, between: isPieces ? readyKit() : null,
      // On a phone the text sits between the two drawings, so the pieces hurry past it.
      crossing: isPieces && width < 700 ? clamp((travel - 0.42) / 0.18) : travel,
      from, to: poseB === poseA ? from : to, poseA, poseB, time, travel: poseB === poseA ? 0 : travel, intro,
      pointer: [pointer.x, pointer.y, pointer.force * (isPieces ? clamp(1 - Math.min(travel, 1 - travel) * 14) : 1), small ? 80 : 135],
      words, wordCount,
      shadow: settled > 0
        ? { index: resting, pose: travel < 0.5 ? poseA : poseB, ground: floor! + (resting === 0 ? open * OPENING : 0), strength: settled * 0.34, blur }
        : null,
    })
  }

  const aim = (event: PointerEvent) => {
    pointer.toX = event.clientX
    pointer.toY = event.clientY - offset
    if (pointer.force < 0.05) {
      pointer.x = pointer.toX
      pointer.y = pointer.toY
    }
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    aim(event)
    pointer.target = 1
    pointer.tiltX = event.clientX / width - 0.5
    pointer.tiltY = event.clientY / height - 0.5
  }
  const onTap = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return
    aim(event)
    pointer.force = 0.8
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
  const observer = new ResizeObserver(resize)

  resize()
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
