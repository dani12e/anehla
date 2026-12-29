import { PARTS } from './parts'

const COLOURS = {
  base: 'var(--colour-bronze)',
  middle: 'var(--colour-primary)',
  apex: 'var(--colour-accent)',
}

export type PartName = keyof typeof PARTS

interface MarkProps {
  className?: string
  /** Parts drawn in full colour. The others are shown as outlines. */
  filled?: PartName[]
  /** Draws the whole mark in one colour, for use on dark backgrounds. */
  mono?: string
}

const ALL: PartName[] = ['base', 'middle', 'apex']

function Mark({ className, filled = ALL, mono }: MarkProps) {
  return (
    <svg className={className} viewBox="1610 464 948 1040" aria-hidden="true" focusable="false">
      {ALL.map((name) => {
        const isFilled = filled.includes(name)
        return PARTS[name].map((d) => (
          <path
            key={d}
            d={d}
            fill={isFilled ? (mono ?? COLOURS[name]) : 'none'}
            stroke={isFilled ? 'none' : '#A9AEAB'}
            strokeWidth={isFilled ? 0 : 6}
          />
        ))
      })}
    </svg>
  )
}

export default Mark
