/** Rotations as nine numbers, row by row. Space: x right, y down, z towards the viewer. */
export type Matrix = number[]

export const multiply = (a: Matrix, b: Matrix): Matrix =>
  [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]))
export const aroundY = (a: number): Matrix => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)]
export const aroundX = (a: number): Matrix => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)]
/** A positive angle lowers the right-hand side. */
export const aroundZ = (a: number): Matrix => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]
