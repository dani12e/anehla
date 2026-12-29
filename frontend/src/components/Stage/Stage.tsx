import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './Stage.css'

/**
 * Wraps the page and draws the 3D grains behind its text. The flat drawings
 * stay in place whenever the grains cannot or should not run: no WebGL2,
 * reduced motion, data saving, a very slow device, or before the code has loaded.
 */
function Stage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    let stop: (() => void) | null = null
    let isCancelled = false

    const end = () => {
      stop?.()
      stop = null
      host.current?.replaceChildren()
      setIsLive(false)
    }
    const begin = async () => {
      if (still.matches || saveData) return
      const { startStage } = await import('./engine')
      if (isCancelled || !host.current || !root.current) return
      const canvas = document.createElement('canvas')
      canvas.addEventListener('webglcontextlost', end)
      host.current.replaceChildren(canvas)
      stop = startStage(canvas, root.current, end)
      if (stop) setIsLive(true)
      else end()
    }
    const onChange = () => { if (still.matches) end(); else void begin() }

    void begin()
    still.addEventListener('change', onChange)
    return () => {
      isCancelled = true
      still.removeEventListener('change', onChange)
      stop?.()
    }
  }, [])

  return (
    <div ref={root} className={`stage ${isLive ? 'is-live' : ''}`}>
      <div ref={host} className="stage-canvas" aria-hidden="true" />
      {children}
    </div>
  )
}

export default Stage
