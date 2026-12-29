/** Gemini: right ascension (hours), declination (degrees), drawn size. J2000. */
export const STARS = {
  castor: [7.577, 31.89, 6], pollux: [7.755, 28.03, 7], tau: [7.185, 30.25, 3.5], theta: [6.88, 33.96, 4],
  iota: [7.429, 27.8, 4], upsilon: [7.599, 26.9, 3.5], kappa: [7.741, 24.4, 4], delta: [7.335, 21.98, 4],
  epsilon: [6.732, 25.13, 4.5], mu: [6.383, 22.51, 5], eta: [6.248, 22.51, 4.5], nu: [6.483, 20.21, 3.5],
  zeta: [7.068, 20.57, 3.5], gamma: [6.628, 16.4, 9], lambda: [7.302, 16.54, 4], xi: [6.755, 12.9, 4.5],
} as const

export type Star = keyof typeof STARS

export const STAR_LINES: Star[][] = [
  ['castor', 'tau', 'epsilon', 'mu', 'eta'], ['tau', 'theta'], ['epsilon', 'nu'], ['tau', 'iota', 'upsilon', 'pollux'],
  ['upsilon', 'kappa'], ['upsilon', 'delta', 'zeta', 'gamma'], ['delta', 'lambda', 'xi'],
]
