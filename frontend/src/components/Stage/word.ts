import { capital, sky } from './formations'
import { LETTERS } from './letters'
import { createRenderer, WHOLE } from './renderer'
import type { Act } from './renderer'

/**
 * A star's name in solid letters. Every letter travels half a circle around the
 * middle of the word while still facing the visitor, so ALHENA becomes ANEHLA.
 */
const WORD = 'ALHENA'
const KINDS = [...new Set(WORD)]
const TOTAL = [...WORD].reduce((sum, letter) => sum + LETTERS[letter].width, 0) / 1000
/** The middle of each letter, measured from the middle of the word, in ems. */
const PLACES = [...WORD].map((letter, i) =>
  [...WORD].slice(0, i).reduce((sum, l) => sum + LETTERS[l].width / 1000, 0) + LETTERS[letter].width / 2000 - TOTAL / 2)

const rotation = (yaw: number, pitch: number) => {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  return [cy, 0, sy, -sp * sy, cp, sp * cy, -cp * sy, -sp, cp * cy]
}

export interface Word {
  /** Turns to one of the two names: 0 for the star's, 1 for ours. */
  show: (side: number) => void
  stop: () => void
}

export function startWord(canvas: HTMLCanvasElement, area: HTMLElement, onSide: (side: number) => void, onTooSlow: () => void): Word | null {
  const renderer = createRenderer(canvas)
  if (!renderer) return null
  KINDS.forEach((letter, i) => renderer.load(i, capital(letter)))
  renderer.load(KINDS.length, sky())

  let width = 0
  let height = 0
  let frame = 0
  let last = 0
  let slowness = 16
  let sharpness = 2
  let turned = 0 // in half turns: even numbers read Alhena, odd ones Anehla
  let goal = 0
  let isVisible = true
  let drag: { id: number; x: number; from: number; moved: number } | null = null
  const lean = { x: 0, y: 0, toX: 0, toY: 0 }

  const resize = () => {
    if (!canvas.clientWidth) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.resize(width, height, Math.min(window.devicePixelRatio || 1, sharpness))
  }
  const settle = (to: number) => {
    goal = to
    onSide(Math.abs(goal % 2))
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (last) slowness += (Math.min(now - last, 250) - slowness) * 0.03
    if (slowness > 100) return onTooSlow()
    if (slowness > 30 && sharpness > 1) {
      sharpness = 1
      resize()
    }
    const dt = Math.min((now - (last || now)) / 1000, 0.05)
    last = now
    if (!drag) turned += (goal - turned) * (1 - Math.exp(-dt * 2.6))
    lean.x += (lean.toX - lean.x) * (1 - Math.exp(-dt * 5))
    lean.y += (lean.toY - lean.y) * (1 - Math.exp(-dt * 5))

    const time = now / 1000
    const em = Math.min((width * 0.9) / TOTAL, height * 1.05)
    const angle = turned * Math.PI
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const acts: Act[] = [{
      index: KINDS.length, style: WHOLE, clock: 1,
      pose: { x: width / 2 - lean.x * 26, y: height / 2 - lean.y * 18, z: -500, scale: width * 1.6, m: rotation(0, 0) },
    }]
    PLACES.forEach((place, i) => {
      const side = place * em
      acts.push({
        index: KINDS.indexOf(WORD[i]), style: WHOLE, clock: 1,
        pose: {
          x: width / 2 + side * c,
          y: height / 2 + Math.sin(time * 0.8 + place * 1.6) * em * 0.008 + side * s * 0.12,
          z: side * s * 0.85,
          scale: em,
          m: rotation(lean.x * 0.5 - 0.16 * c + s * 0.5, lean.y * 0.24 + 0.05),
        },
      })
    })
    renderer.draw({ acts, time, open: 0, pointer: [0, 0, 0, 1], words: new Float32Array(0), wordCount: 0 })
  }
  const run = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (isVisible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  const onDown = (event: PointerEvent) => {
    if (event.button) return
    drag = { id: event.pointerId, x: event.clientX, from: turned, moved: 0 }
    area.setPointerCapture(event.pointerId)
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') {
      const box = area.getBoundingClientRect()
      lean.toX = (event.clientX - box.left) / box.width - 0.5
      lean.toY = (event.clientY - box.top) / box.height - 0.5
    }
    if (drag?.id !== event.pointerId) return
    drag.moved = (event.clientX - drag.x) / (width * 0.7)
    turned = drag.from + drag.moved
  }
  const onUp = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return
    // A short pull is enough to carry the word all the way round.
    const { from, moved } = drag
    drag = null
    if (event.type === 'pointerup') settle(Math.abs(moved) > 0.12 ? Math.round(from) + (Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved)))) : Math.round(from))
  }
  const onLeave = () => { lean.toX = lean.toY = 0 }

  const sizes = new ResizeObserver(resize)
  const sight = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    run()
  })
  resize()
  sizes.observe(canvas)
  sight.observe(canvas)
  area.addEventListener('pointerdown', onDown)
  area.addEventListener('pointermove', onMove, { passive: true })
  area.addEventListener('pointerup', onUp)
  area.addEventListener('pointercancel', onUp)
  area.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', run)
  run()

  return {
    show: (side) => { if (Math.abs(goal % 2) !== side) settle(goal + 1) },
    stop: () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      sight.disconnect()
      area.removeEventListener('pointerdown', onDown)
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerup', onUp)
      area.removeEventListener('pointercancel', onUp)
      area.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', run)
      renderer.destroy()
    },
  }
}
