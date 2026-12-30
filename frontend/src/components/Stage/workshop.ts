import { attach, isPhone, PHONE_DETAIL } from './attach'
import { setDetail } from './shape'
import { balance, dayAndNight, roadAndAir } from './models'
import type { Model } from './models'
import { createRenderer, WHOLE } from './renderer'
import { aroundX, aroundY, multiply } from './turns'

/**
 * Runs the three machines on the About page. They share one canvas, which stays
 * in view while the section scrolls; each machine is drawn where its slot is.
 */
const BUILD: Record<string, () => Model> = { balance, day: dayAndNight, road: roadAndAir }
const NOWHERE = { words: new Float32Array(0), wordCount: 0, open: 0, pointer: [0, 0, 0, 1] as [number, number, number, number] }

export function startWorkshop(canvas: HTMLCanvasElement, root: HTMLElement, isStill: boolean, onTooSlow: () => void) {
  setDetail(isPhone() ? PHONE_DETAIL : 1)
  const renderer = createRenderer(canvas)
  if (!renderer) return null
  const slots = [...root.querySelectorAll<HTMLElement>('[data-model]')].map((element) => ({
    element,
    labels: [...element.querySelectorAll<HTMLElement>('.model-label')],
    model: undefined as Model | undefined,
    first: 0, // where its parts start in the renderer
    clock: 0,
  }))
  const follow = attach(canvas)
  let loaded = 0
  let width = 0
  let height = 0
  let frame = 0
  let last = 0
  let slowness = 16
  let sharpness = window.innerWidth < 700 ? 1.6 : 2
  let isVisible = true
  const lean = { x: 0, y: 0, toX: 0, toY: 0 }

  const draw = (time: number, dt: number) => {
    follow?.()
    const seen = document.documentElement.clientHeight
    const canvasBox = canvas.getBoundingClientRect()
    let hasBuilt = false
    const acts = slots.flatMap((slot) => {
      const box = slot.element.getBoundingClientRect()
      const [left, top] = [box.left - canvasBox.left, box.top - canvasBox.top]
      if (box.top > seen + 200 || box.bottom < -60) return []
      if (!slot.model) {
        // Build one at a time, a little before it comes into view.
        if (hasBuilt) return []
        hasBuilt = true
        slot.model = BUILD[slot.element.dataset.model!]()
        slot.first = loaded
        slot.model.parts.forEach((part) => renderer.load(loaded++, part))
        slot.element.classList.add('is-ready')
      }
      const { model } = slot
      // Each starts its round once most of it can be seen.
      if (box.top + box.height * 0.6 < seen) slot.clock += dt
      const { parts, labels } = model.pose(isStill ? model.still : slot.clock % model.round)
      const view = multiply(aroundX(model.pitch + lean.y * 0.14), aroundY(model.yaw + lean.x * 0.34))
      const scale = Math.min(box.width, box.height * 1.16)
      const [x, y] = [left + box.width / 2, top + box.height / 2 - model.lift * scale]
      const eye: [number, number] = follow ? [x, y] : [width / 2, height / 2]
      const place = (p: number[]) => [0, 1, 2].map((r) => (view[r * 3] * p[0] + view[r * 3 + 1] * p[1] + view[r * 3 + 2] * p[2]) * scale)

      labels.forEach((point, i) => {
        const label = slot.labels[i]
        if (!label) return
        const [a, b, c] = place(point)
        const near = 1700 / (1700 - c)
        const half = label.offsetWidth / 2
        const across = eye[0] + (x + a - eye[0]) * near - left
        const down = eye[1] + (y + b - eye[1]) * near - top
        label.style.transform = `translate(${Math.max(half, Math.min(box.width - half, across))}px, ${down}px) translate(-50%, -50%)`
      })
      return parts.filter(({ size = 1 }) => size > 0.01).map(({ part, at, turn, size = 1 }, i) => {
        const [a, b, c] = place(at)
        return {
          index: slot.first + part,
          style: WHOLE,
          clock: 1,
          eye,
          pose: { x: x + a, y: y + b, z: c, scale: scale * size, m: turn ? multiply(view, turn) : view },
          shadow: i ? undefined : { ground: model.floor, strength: model.shade, blur: 0.05 },
        }
      })
    })
    if (acts.length) renderer.draw({ ...NOWHERE, acts, time })
    else renderer.clear()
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
    lean.x += (lean.toX - lean.x) * (1 - Math.exp(-dt * 4))
    lean.y += (lean.toY - lean.y) * (1 - Math.exp(-dt * 4))
    draw(isStill ? 0 : now / 1000, dt)
  }
  const resize = () => {
    if (!canvas.clientWidth) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.resize(width, height, Math.min(window.devicePixelRatio || 1, sharpness))
  }
  const resume = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (isVisible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || isStill) return
    lean.toX = event.clientX / window.innerWidth - 0.5
    lean.toY = event.clientY / window.innerHeight - 0.5
  }

  const sizes = new ResizeObserver(resize)
  const sight = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    resume()
  }, { rootMargin: '300px 0px' })
  resize()
  sizes.observe(canvas)
  sight.observe(root)
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('visibilitychange', resume)

  return () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    sight.disconnect()
    window.removeEventListener('pointermove', onMove)
    document.removeEventListener('visibilitychange', resume)
    renderer.destroy()
  }
}
