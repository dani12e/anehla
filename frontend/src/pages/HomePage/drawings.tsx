import { STARS, STAR_LINES } from './stars'
import type { Star } from './stars'

/** Line drawings for the homepage. One style: ink lines, gold for the thing that matters, teal joints. */

export function SolarGrid() {
  return (
    <svg className="drawing flat" viewBox="0 0 560 300" role="img" aria-label="Solar panels feeding a shared battery, which supplies three homes, each with a meter">
      <g className="ln">
        <path d="M20 118 74 46H214L160 118Z M66.7 118 120.7 46 M113.3 118 167.3 46 M47 82H187" />
        <path d="M90 118V168H214" />
        <path d="M214 122H292V214H214Z M236 122V110H270V122" />
        <path d="M292 168H372 M372 52V262 M372 52H430 M372 157H430 M372 262H430" />
        <path d="M456 76V44L488 16 520 44V76Z M456 181V149L488 121 520 149V181Z M456 286V254L488 226 520 254V286Z" />
        <path d="M430 42H446V62H430Z M430 147H446V167H430Z M430 252H446V272H430Z" className="bg" />
        <path d="M446 52H456 M446 157H456 M446 262H456" />
      </g>
      <path d="M224 164H282V204H224Z" className="gold" />
      <g className="teal-dot"><circle cx="372" cy="52" r="6" /><circle cx="372" cy="168" r="6" /><circle cx="372" cy="262" r="6" /><circle cx="90" cy="168" r="6" /></g>
    </svg>
  )
}

export function Drone() {
  return (
    <svg className="drawing flat" viewBox="0 0 560 300" role="img" aria-label="A four-rotor drone carrying a parcel along a planned route between two points">
      <g className="ln">
        <path d="M34 262C120 262 116 190 190 168 M370 132C444 110 440 38 526 38" className="dash" />
        <path d="M222 92 338 208 M338 92 222 208" />
        <circle cx="212" cy="82" r="40" className="bg" /><circle cx="348" cy="82" r="40" className="bg" />
        <circle cx="212" cy="218" r="40" className="bg" /><circle cx="348" cy="218" r="40" className="bg" />
        <path d="M180 82H244 M316 82H380 M180 218H244 M316 218H380" />
        <path d="M252 112H308L320 130V170L308 188H252L240 170V130Z" className="bg" />
      </g>
      <path d="M260 130H300V170H260Z" className="gold" />
      <path d="M280 130V170" className="ln" />
      <g className="teal-dot"><circle cx="212" cy="82" r="5" /><circle cx="348" cy="82" r="5" /><circle cx="212" cy="218" r="5" /><circle cx="348" cy="218" r="5" /><circle cx="34" cy="262" r="8" /><circle cx="526" cy="38" r="8" /></g>
    </svg>
  )
}

// East is left, as the constellation appears in the sky.
const x = (star: Star) => Math.round((7.86 - STARS[star][0]) * 15 * 0.92 * 20 + 20)
const y = (star: Star) => Math.round((35 - STARS[star][1]) * 20 + 14)

export function Gemini() {
  return (
    <svg className="gemini" viewBox="0 0 560 490" role="img" aria-label="The constellation Gemini, with the star Alhena marked in gold">
      {STAR_LINES.map((line) => (
        <polyline key={line.join()} className="flat" points={line.map((s) => `${x(s)},${y(s)}`).join(' ')} fill="none" stroke="#CECECE" strokeOpacity=".55" strokeWidth="1.5" />
      ))}
      {(Object.keys(STARS) as Star[]).map((s) => (
        <circle key={s} className="flat" cx={x(s)} cy={y(s)} r={STARS[s][2]} fill={s === 'gamma' ? 'var(--colour-accent)' : '#fff'} />
      ))}
      <circle cx={x('gamma')} cy={y('gamma')} r="19" className="flat" fill="none" stroke="var(--colour-accent)" strokeWidth="1.5" />
      <text x={x('gamma') + 32} y={y('gamma') + 8}>Alhena</text>
    </svg>
  )
}
