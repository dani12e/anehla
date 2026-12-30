/**
 * Phones scroll the page before a script can react, so anything a script keeps
 * in place trembles. On those the canvas is part of the page instead: it scrolls
 * with the text, and moves along only when the visitor nears its edge.
 */
export const isPhone = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 860
/** The canvas is this many screens tall. */
const SCREENS = 2

/** How finely round things are cut there. */
export const PHONE_DETAIL = 0.5

export function attach(canvas: HTMLCanvasElement) {
  const host = canvas.parentElement
  if (!host || !isPhone()) return null
  host.classList.add('is-attached')
  let top = NaN
  let height = 0
  let width = 0
  let screen = 0

  /** The address bar comes and goes while scrolling, so only a change of width counts. */
  const fit = () => {
    if (host.clientWidth === width) return
    width = host.clientWidth
    screen = Math.max(window.innerHeight, document.documentElement.clientHeight)
    height = Math.round(screen * SCREENS)
    canvas.style.height = `${height}px`
    top = NaN
  }
  /** Keeps the canvas around what can be seen. */
  const follow = () => {
    fit()
    const from = -host.getBoundingClientRect().top
    const last = Math.max(0, host.clientHeight - height)
    const isCovered = from >= top - 1 && from + screen <= top + height + 1
    const isAtEnd = (top <= 0 && from < 0) || (top >= last && from + screen > last + height)
    if (isCovered || isAtEnd) return
    // Leave most of the spare room in the direction of travel.
    const spare = height - screen
    const ahead = Number.isNaN(top) ? 0.5 : from < top ? 0.85 : 0.15
    top = Math.round(Math.max(0, Math.min(last, from - spare * ahead)))
    canvas.style.top = `${top}px`
  }
  follow()
  return follow
}
