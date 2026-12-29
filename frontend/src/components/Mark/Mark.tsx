import { PARTS } from './parts'

const COLOURS = {
  base: 'var(--colour-bronze)',
  middle: 'var(--colour-primary)',
  apex: 'var(--colour-accent)',
}

export type PartName = keyof typeof PARTS

interface MarkProps {
  className?: string
  /** Parts drawn in full colour. The others wait in pale grey. */
  filled?: PartName[]
  /** Draws the whole mark in one colour, for use on dark backgrounds. */
  mono?: string
}

const ALL: PartName[] = ['base', 'middle', 'apex']

function Mark({ className, filled = ALL, mono }: MarkProps) {
  return (
    <svg className={className} viewBox="1610 464 948 1040" aria-hidden="true" focusable="false">
      {ALL.map((name) =>
        PARTS[name].map((d) => (
          <path
            key={d}
            d={d}
            fill={filled.includes(name) ? (mono ?? COLOURS[name]) : '#E3E6E4'}
          />
        )),
      )}
    </svg>
  )
}

export default Mark
