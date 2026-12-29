import { useState } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../../components/Footer/Footer'
import Header from '../../components/Header/Header'
import Orrery from '../../components/Orrery/Orrery'
import Workshop from '../../components/Workshop/Workshop'
import './AboutPage.css'

const SKILLS = ['Software', 'Artificial intelligence', 'Electronics', 'Engineering', 'Infrastructure']
const PROJECTS = [
  { name: 'Finance companion', uses: [0, 1] },
  { name: 'Community solar grid', uses: [0, 2, 3, 4] },
  { name: 'Drone delivery', uses: [0, 1, 2, 3] },
]

function AboutPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main" className="about">
        <section className="about-hero">
          <div className="wrap about-hero-text">
            <h1>We follow the problem, not the industry.</h1>
            <p>
              Anehla is named after Alhena, a bright star in the constellation Gemini. Here it sits at
              the centre, with the three problems we are working on travelling around it: personal
              finance, community power and delivery by air.
            </p>
          </div>
          <Orrery />
        </section>

        <section className="about-problems" aria-labelledby="problems-title">
          <div className="wrap"><h2 id="problems-title">What we are working on, and why</h2></div>
          <Workshop />
        </section>

        <Skills />

        <section className="about-purpose">
          <div className="wrap">
            <div>
              <h2>Our mission</h2>
              <p>We build intelligent products and technologies that turn complexity into opportunity.</p>
            </div>
            <div>
              <h2>Our vision</h2>
              <p>To build a global technology enterprise creating the systems, products, and ideas that define tomorrow.</p>
            </div>
          </div>
        </section>

        <section className="wrap about-answers" aria-labelledby="answers-title">
          <h2 id="answers-title">Straight answers</h2>
          <dl>
            <div>
              <dt>Can I use anything yet?</dt>
              <dd>Not yet. The finance companion is being built now. The solar grid and drone delivery are early engineering projects, and neither has been deployed.</dd>
            </div>
            <div>
              <dt>Are you a fintech?</dt>
              <dd>No. Personal finance is where we are starting. We are set up to follow the problem, not a single industry.</dd>
            </div>
            <div>
              <dt>Are you an agency?</dt>
              <dd>No. We work on our own products. For partnerships and collaborations, write to <a href="mailto:info@anehla.com">info@anehla.com</a>.</dd>
            </div>
            <div>
              <dt>How do I hear when something is ready?</dt>
              <dd><Link to="/#waitlist">Join the waitlist</Link> for early access to the finance companion.</dd>
            </div>
          </dl>
        </section>
      </main>
      <Footer />
    </>
  )
}

/** Which skills each project draws on, drawn like a constellation. */
function Skills() {
  const [active, setActive] = useState<number | null>(null)
  const from = (i: number) => (i + 0.5) * (100 / SKILLS.length)
  const to = (i: number) => (i + 0.5) * (100 / PROJECTS.length)

  return (
    <section className="wrap about-skills" aria-labelledby="skills-title">
      <div className="about-head">
        <h2 id="skills-title">Different problems, shared skills</h2>
        <p>Nothing here belongs to one industry. Choose a project to see what it draws on.</p>
      </div>
      <div className="skills">
        <ul>
          {SKILLS.map((skill, i) => (
            <li key={skill} className={active === null || PROJECTS[active].uses.includes(i) ? '' : 'is-faint'}>{skill}</li>
          ))}
        </ul>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {PROJECTS.flatMap((project, p) => project.uses.map((skill) => (
            <path
              key={`${p}-${skill}`}
              className={active === null ? '' : active === p ? 'is-lit' : 'is-faint'}
              d={`M0 ${from(skill)}C45 ${from(skill)} 55 ${to(p)} 100 ${to(p)}`}
            />
          )))}
        </svg>
        <div className="skills-projects">
          {PROJECTS.map((project, p) => (
            <button
              key={project.name}
              type="button"
              aria-pressed={active === p}
              aria-label={`${project.name}: ${project.uses.map((i) => SKILLS[i]).join(', ')}`}
              onClick={() => setActive(active === p ? null : p)}
            >
              {project.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export default AboutPage
