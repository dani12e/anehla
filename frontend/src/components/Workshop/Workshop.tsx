import { useEffect, useRef, useState } from 'react'
import balance from '../../assets/stills/balance.webp'
import day from '../../assets/stills/day.webp'
import road from '../../assets/stills/road.webp'
import './Workshop.css'

const PROBLEMS = [
  {
    model: 'balance',
    still: balance,
    title: 'Personal finance',
    status: 'In development',
    text: [
      'Say your rent goes up in March. The savings plan you made in January still expects the old amount, and it is easy to notice only when money runs short.',
      'We are building a companion that spots the change early, talks it through with you and helps you set a pace you can keep.',
    ],
    labels: ['Savings', 'Your plan', 'Rent'],
    picture: 'A balance with savings on one side and rent on the other. When the rent gets heavier, the plan slides along the beam until it is level again.',
  },
  {
    model: 'day',
    still: day,
    title: 'Community power',
    status: 'Exploring',
    text: [
      'Solar panels do most of their work around midday. People need their lights on in the evening.',
      'We are studying how neighbours could store the day’s electricity in one shared battery, use it after dark, and see clearly what each home has used and owes.',
    ],
    labels: ['Panels', 'Shared battery', 'Homes'],
    picture: 'Solar panels follow the sun and fill a shared battery. After dark, the battery lights the homes.',
  },
  {
    model: 'road',
    still: road,
    title: 'Drone delivery',
    status: 'Exploring',
    text: [
      'Two places can be close on a map and still be a long drive apart.',
      'We are studying how a small aircraft could carry goods straight across, and what it would take to do that safely: flight control, navigation, route planning and coordination.',
    ],
    labels: ['By road', 'By air'],
    picture: 'A van follows a road around the hills while a drone crosses above them.',
  },
]

/**
 * The three problems, each with a small working machine that shows it. Without
 * WebGL2, on very slow devices or when saving data, pictures take their place.
 */
function Workshop() {
  const root = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    let isCancelled = false
    let stop: (() => void) | null = null
    const end = () => {
      stop?.()
      stop = null
      host.current?.replaceChildren()
      setIsLive(false)
    }
    const begin = async () => {
      const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
      if (saveData) return end()
      const { startWorkshop } = await import('../Stage/workshop')
      if (isCancelled || !host.current || !root.current) return
      const canvas = document.createElement('canvas')
      canvas.addEventListener('webglcontextlost', end)
      host.current.replaceChildren(canvas)
      stop = startWorkshop(canvas, root.current, window.matchMedia('(prefers-reduced-motion: reduce)').matches, end)
      if (stop) setIsLive(true)
      else end()
    }
    // Nothing is fetched until the visitor is on the way there.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      begin().catch(end)
    }, { rootMargin: '900px 0px' })
    observer.observe(root.current!)
    return () => {
      isCancelled = true
      observer.disconnect()
      stop?.()
    }
  }, [])

  return (
    <div ref={root} className={`workshop ${isLive ? 'is-live' : ''}`}>
      <div ref={host} className="workshop-canvas" aria-hidden="true" />
      {PROBLEMS.map(({ model, still, title, status, text, labels, picture }) => (
        <article key={model} className="wrap problem">
          <div className="problem-text">
            <h3>{title}</h3>
            <p className="problem-status">{status}</p>
            {text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <div className="model" data-model={model} role="img" aria-label={picture}>
            <img src={still} loading="lazy" alt="" />
            {labels.map((label) => <span key={label} className="model-label">{label}</span>)}
          </div>
        </article>
      ))}
    </div>
  )
}

export default Workshop
