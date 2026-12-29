import { useEffect, useRef } from 'react'
import { PARTS } from './parts'
import './AssemblyMark.css'

const GAP = 120
const OPENING_MS = 1100

const GUIDES = [
  'M1891 806V926', 'M1964 851V971', 'M2194 860V980', 'M2308 795V915',
  'M1756 1283V1453', 'M1855 1299V1475', 'M2279 1283V1466', 'M2419 1277V1451',
]

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const easeOut = (value: number) => 1 - (1 - value) ** 3

/**
 * The logo as an exploded drawing. It opens into its three parts on load,
 * then fits back together as the visitor scrolls on.
 * With reduced motion it stays open and still.
 */
function AssemblyMark() {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current
    if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const startedAt = performance.now()

    const draw = (now: number) => {
      frame = 0
      const opening = clamp((now - startedAt) / OPENING_MS)
      const box = svg.getBoundingClientRect()
      const centre = box.top + box.height / 2
      // Open while it is being read, then closed within a short scroll so the
      // finished A is seen before it leaves the screen.
      const start = Math.min(window.innerHeight * 0.4, centre + window.scrollY)
      const scrolled = 1 - clamp((start - centre) / (window.innerHeight * 0.2))
      svg.style.setProperty('--open', String(easeOut(opening) * scrolled))
      if (opening < 1) request()
    }

    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    request()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  return (
    <svg
      ref={ref}
      className="assembly flat"
      viewBox="1600 330 1310 1310"
      role="img"
      aria-label="The Anehla A drawn as three parts that fit together: Identify at the base, Build in the middle, Evolve at the top"
    >
      <g className="assembly-guides">
        {GUIDES.map((d) => <path key={d} d={d} />)}
      </g>
      <g className="assembly-part" style={{ '--shift': `${-GAP}px` } as React.CSSProperties}>
        {PARTS.apex.map((d) => <path key={d} className="assembly-solid" d={d} fill="var(--colour-accent)" />)}
        <Label x={2175} y={680} text="Evolve" />
      </g>
      <g>
        {PARTS.middle.map((d) => <path key={d} className="assembly-solid" d={d} fill="var(--colour-primary)" />)}
        <Label x={2330} y={1090} text="Build" />
      </g>
      <g className="assembly-part" style={{ '--shift': `${GAP}px` } as React.CSSProperties}>
        {PARTS.base.map((d) => <path key={d} className="assembly-solid" d={d} fill="var(--colour-bronze)" />)}
        <Label x={2440} y={1450} text="Identify" />
      </g>
    </svg>
  )
}

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g className="assembly-label">
      <path d={`M${x} ${y}H2690`} />
      <circle cx={x} cy={y} r="8" />
      <text x="2708" y={y + 15}>{text}</text>
    </g>
  )
}

export default AssemblyMark
