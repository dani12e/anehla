import { useEffect, useRef, useState } from 'react'
import type { Word } from '../Stage/word'
import './StarName.css'

const NAMES = [
  { word: 'Alhena', note: 'the star' },
  { word: 'Anehla', note: 'the company' },
]

/**
 * The star's name turning round into the company's. It turns once by itself,
 * then the visitor can drag it or use the two names below. Without WebGL2, with
 * reduced motion or data saving, the names are plain large text.
 */
function StarName() {
  const area = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const word = useRef<Word | null>(null)
  const [isLive, setIsLive] = useState(false)
  const [side, setSide] = useState(1)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (still || saveData) return
    let isCancelled = false
    let timer = 0

    const end = () => {
      word.current?.stop()
      word.current = null
      host.current?.replaceChildren()
      setIsLive(false)
      setSide(1)
    }
    void import('../Stage/word').then(({ startWord }) => {
      if (isCancelled || !host.current || !area.current) return
      const canvas = document.createElement('canvas')
      canvas.addEventListener('webglcontextlost', end)
      host.current.replaceChildren(canvas)
      word.current = startWord(canvas, area.current, setSide, end)
      if (!word.current) return end()
      setIsLive(true)
      setSide(0)
      timer = window.setTimeout(() => word.current?.show(1), 1500)
    })
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
      word.current?.stop()
      word.current = null
    }
  }, [])

  const show = (next: number) => {
    word.current?.show(next)
    if (!word.current) setSide(next)
  }

  return (
    <div className={`star-name ${isLive ? 'is-live' : ''}`}>
      <div ref={area} className="star-name-stage">
        <div ref={host} className="star-name-canvas" aria-hidden="true" />
        <p className="star-name-flat" aria-hidden="true">{NAMES[side].word}</p>
      </div>
      <div className="wrap star-name-sides" role="group" aria-label="Turn the name around">
        {NAMES.map(({ word: name, note }, i) => (
          <button key={name} type="button" aria-pressed={side === i} onClick={() => show(i)}>
            <strong>{name}</strong> {note}
          </button>
        ))}
      </div>
    </div>
  )
}

export default StarName
