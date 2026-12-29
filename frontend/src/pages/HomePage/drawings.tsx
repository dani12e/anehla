import drone from '../../assets/stills/drone.webp'
import savings from '../../assets/stills/plan.webp'
import savingsPhone from '../../assets/stills/plan-phone.webp'
import solar from '../../assets/stills/solar.webp'
import { STARS, STAR_LINES } from './stars'
import type { Star } from './stars'

/** Pictures of the 3D forms, for whenever those cannot run. */

export function SolarGrid() {
  return <img className="still flat" src={solar} loading="lazy" alt="Solar panels feeding a shared battery, which supplies three homes" />
}

export function Drone() {
  return <img className="still flat" src={drone} loading="lazy" alt="A four-rotor drone carrying a parcel" />
}

export function Savings() {
  return (
    <picture>
      <source media="(max-width: 520px)" srcSet={savingsPhone} />
      <img className="flat" src={savings} loading="lazy" alt="" />
    </picture>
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
