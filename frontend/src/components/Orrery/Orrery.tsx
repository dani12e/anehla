import { useEffect, useRef, useState } from 'react'
import still from '../../assets/stills/orrery.webp'
import './Orrery.css'

const PROJECTS = ['Personal finance', 'Community power', 'Drone delivery']

/**
 * A clockwork model with a star at its centre and Anehla's three projects
 * travelling around it. With reduced motion it stands still. Without WebGL2,
 * on very slow devices or when saving data, a picture takes its place.
 */
function Orrery() {
  const area = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData) return
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let isCancelled = false
    let stop: (() => void) | null = null

    const end = () => {
      stop?.()
      stop = null
      host.current?.replaceChildren()
      setIsLive(false)
    }
    void import('../Stage/machine').then(({ startMachine }) => {
      if (isCancelled || !host.current || !area.current) return
      const canvas = document.createElement('canvas')
      canvas.addEventListener('webglcontextlost', end)
      host.current.replaceChildren(canvas)
      stop = startMachine(canvas, area.current, [...area.current.querySelectorAll<HTMLElement>('.orrery-label')], isStill, end)
      if (stop) setIsLive(true)
      else end()
    })
    return () => {
      isCancelled = true
      stop?.()
    }
  }, [])

  return (
    <div
      ref={area}
      className={`orrery ${isLive ? 'is-live' : ''}`}
      role="img"
      aria-label="A clockwork model: a gold star at the centre, with personal finance, community power and drone delivery travelling around it on geared arms"
    >
      <div ref={host} className="orrery-canvas" />
      {PROJECTS.map((name) => <span key={name} className="orrery-label">{name}</span>)}
      <img className="orrery-flat" src={still} alt="" />
    </div>
  )
}

export default Orrery
