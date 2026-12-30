import { createRenderer, DROP, GLIDE, GROW, LOOSE, MAX_WORDS, WHOLE } from './renderer'
import type { Act, Pose } from './renderer'
import { attach, isPhone, PHONE_DETAIL } from './attach'
import { setDetail } from './shape'
import { components, drone, gemini, letterA, OPENING, plan, solarGrid } from './formations'
import type { Formation } from './formations'

/**
 * Moves the 3D drawings on the page. Each has a slot, marked with data-slot, so
 * layout stays in CSS. As the page scrolls, the logo closes, coins drop into
 * stacks, the solar grid is put together and then trades its pieces for a drone's
 * by way of loose components, the drone flies off, and the stars light up.
 */

const INTRO_MS = 1900
/** Once formed, the logo opens into its three parts. */
const OPEN_MS = 900
/** Loose pieces shrink away close to anything people read. */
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
  setDetail(isPhone() ? PHONE_DETAIL : 1)
  const renderer = createRenderer(canvas)
  if (!renderer || !slots.length) return null

  let width = 0
  let height = 0
  let offset = 0 // where the canvas starts on the screen
  let viewTop = 0 // what can be seen starts below the header
  let viewHeight = 0
  const follow = attach(canvas)
  let sharpness = small ? 1.6 : 2
  let slowness = 16 // running average, in milliseconds per frame
  const formations: (Formation | undefined)[] = []
  const solarAt = slots.findIndex((slot) => slot.dataset.slot === 'solar')
  const droneAt = slots.findIndex((slot) => slot.dataset.slot === 'drone')
  const kit = slots.length // the loose components are kept after the slots' own forms
  const logo = slots[0].querySelector('svg')

  const build = (slot: HTMLElement): Formation => {
    switch (slot.dataset.slot) {
      case 'a': return letterA()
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
        return plan(box.height / box.width, (x) => {
          const i = Math.min(399, Math.floor(x * 400))
          return heights[i] + (heights[i + 1] - heights[i]) * (x * 400 - i)
        })
      }
      case 'solar': return solarGrid()
      case 'drone': return drone()
      default: return gemini()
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
    viewTop = follow ? (document.querySelector('header')?.offsetHeight ?? 0) + 1 : offset
    viewHeight = follow ? document.documentElement.clientHeight - viewTop : height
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
    // Keep it smooth: drop to fewer pixels first, then to the pictures.
    if (now > last) slowness += (Math.min(now - last, 250) - slowness) * 0.03
    if (slowness > 100) return onTooSlow()
    if (slowness > 36 && sharpness > 1) {
      sharpness = 1
      resize()
    }
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const time = (now - first) / 1000
    if (follow) {
      follow()
      offset = canvas.getBoundingClientRect().top
    }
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
      return box.top - viewTop + box.height / 2
    })
    let target = 0
    for (let i = 0; i < slots.length - 1; i++) {
      const leave = centres[i] - viewHeight * 0.3
      const arrive = centres[i + 1] - viewHeight * 0.68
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
    const travel = progress - from
    const isTrading = from === solarAt && travel > 0

    let wordCount = 0
    if (isTrading)
      for (const element of readable) {
        const box = element.getBoundingClientRect()
        if (box.bottom < viewTop - 46 || box.top > viewTop + viewHeight + 46 || wordCount === MAX_WORDS) continue
        words.set([box.left, box.top - offset, box.right, box.bottom - offset], wordCount++ * 4)
      }

    const shadowOf = (i: number, strength: number) => {
      const { floor, blur = 0.046 } = ready(i)
      return floor === undefined ? undefined : { ground: floor + (i === 0 ? open * OPENING : 0), blur, strength: clamp(strength) }
    }
    const whole = (i: number, at = pose(i, time)): Act => ({ index: i, pose: at, style: WHOLE, clock: 1, shadow: shadowOf(i, 1) })
    const arriving = (i: number): Act => {
      const at = pose(i, time)
      const shadow = shadowOf(i, travel * 4 - 3)
      if (i === slots.length - 1) return { index: i, pose: at, style: GROW, clock: travel, pace: [0.45, 0.35, 0.2], shadow }
      if (i === solarAt) return { index: i, pose: at, style: GLIDE, clock: travel, pace: [0.3, 0.3, 0.38], cloud: [at.x, at.y, at.scale, 0.35], shadow }
      return { index: i, pose: at, style: DROP, clock: travel, pace: [0.5, 0.36, 0.14], shadow }
    }

    const acts: Act[] = []
    if (intro < 1 && progress === 0) {
      const at = pose(0, time)
      acts.push({ index: 0, pose: at, style: GLIDE, clock: intro, pace: [0, 0.35, 0.65], cloud: [at.x, at.y, at.scale * 0.9, 0.3], shadow: shadowOf(0, intro * 4 - 3) })
    } else if (isTrading) {
      const [a, b] = [pose(from, time), pose(from + 1, time)]
      // On a phone the text sits between the two drawings, so the pieces hurry past it.
      const across = width < 700 ? clamp((travel - 0.42) / 0.18) : travel
      const cloud: Act['cloud'] = [a.x + (b.x - a.x) * across, a.y + (b.y - a.y) * across, a.scale + (b.scale - a.scale) * across, 1]
      if (travel < 0.65) acts.push({ index: from, pose: a, style: GLIDE, clock: travel, pace: [0.02, 0.2, 0.42], isLeaving: true, cloud, shadow: shadowOf(from, 1 - travel * 5) })
      if (travel > 0.4) acts.push({ index: from + 1, pose: b, style: GLIDE, clock: travel, pace: [0.4, 0.18, 0.4], cloud, shadow: shadowOf(from + 1, travel * 5 - 4) })
      if (travel > 0.1) acts.push({ index: readyKit(), pose: { x: 0, y: 0, scale: cloud[2], m: [1, 0, 0, 0, 1, 0, 0, 0, 1] }, style: LOOSE, clock: travel, cloud, goal: b })
    } else {
      // The logo, the coins and the finished drone scroll away with the page.
      if (from > 0 && from !== droneAt && from !== slots.length - 1 && slots[from - 1].getBoundingClientRect().bottom > (follow ? 0 : offset)) acts.push(whole(from - 1))
      if (from === droneAt && travel > 0) {
        const at = pose(from, time)
        const gone = clamp((travel - 0.05) / 0.6) ** 2
        if (gone < 1) acts.push({ ...whole(from, { ...at, x: at.x + gone * at.scale * 0.55, y: at.y - gone * at.scale * 0.5, scale: at.scale * (1 - gone) }), shadow: shadowOf(from, 1 - travel * 8) })
      } else acts.push(whole(from))
      if (travel > 0) acts.push(arriving(from + 1))
    }
    // On a phone each form is seen from straight ahead, wherever it is on the screen.
    if (follow)
      for (const act of acts) act.eye = isTrading && act.cloud ? [act.cloud[0], act.cloud[1]] : [act.pose.x, act.pose.y]
    // Off the screen there is nothing to draw, even though the canvas reaches there.
    const isSeen = ({ style, pose: { y, scale } }: Act) =>
      !follow || style !== WHOLE || Math.abs(y + offset - viewTop - viewHeight / 2) < viewHeight / 2 + scale * 0.75
    renderer.draw({ acts: acts.filter(isSeen), time, open, pointer: [pointer.x, pointer.y, pointer.force, small ? 80 : 135], words, wordCount })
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
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    document.removeEventListener('visibilitychange', onVisibility)
    renderer.destroy()
  }
}
