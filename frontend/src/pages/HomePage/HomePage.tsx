import { Link } from 'react-router-dom'
import Header from '../../components/Header/Header'
import Footer from '../../components/Footer/Footer'
import AssemblyMark from '../../components/Mark/AssemblyMark'
import Stage from '../../components/Stage/Stage'
import Mark from '../../components/Mark/Mark'
import type { PartName } from '../../components/Mark/Mark'
import WaitlistForm from '../../components/WaitlistForm/WaitlistForm'
import { Drone, Gemini, SolarGrid } from './drawings'
import './HomePage.css'

const STAGES = [
  { name: 'Understand', text: 'Anehla learns the shape of your finances: what comes in, what goes out, and what you are saving for.' },
  { name: 'Notice', text: 'Your rent goes up. Anehla sees that your savings plan no longer fits, and tells you.' },
  { name: 'Talk', text: 'You ask what it means for the year, and talk through the options in plain language.' },
  { name: 'Adapt', text: 'You choose a new pace, and the plan is updated around your life as it is now.' },
]

const STEPS: { name: string; filled: PartName[]; text: string }[] = [
  { name: 'Identify', filled: ['base'], text: 'We start with a problem that matters, and with the people, businesses and places it affects.' },
  { name: 'Build', filled: ['base', 'middle'], text: 'We turn what we learn into something practical, combining the disciplines the problem calls for.' },
  { name: 'Evolve', filled: ['base', 'middle', 'apex'], text: 'We keep learning and improving as technology, markets and people’s needs change.' },
]

function HomePage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <Stage>
      <main id="main" className="home">
        <section className="wrap home-hero">
          <div>
            <h1>We turn complexity into opportunity.</h1>
            <p>
              Anehla Technologies is a technology enterprise. We build intelligent products and
              systems across industries, starting with personal finance.
            </p>
            <div className="home-hero-actions">
              <Link to="/#building" className="btn">See what we’re building</Link>
              <Link to="/about" className="text-link">About the company</Link>
            </div>
          </div>
          <div className="home-hero-figure" data-slot="a"><AssemblyMark /></div>
        </section>

        <section className="wrap home-intro" aria-label="Who we are">
          <p className="home-mission">
            <span>Our mission</span>
            We build intelligent products and technologies that turn complexity into opportunity.
          </p>
          <div className="home-intro-text">
            <p>
              Some problems need software. Others need software, electronics and engineering
              working together. We are set up to follow the problem, not a single industry.
            </p>
            <p>
              Our interests span software, artificial intelligence, engineering, electronics,
              intelligent systems and infrastructure.
            </p>
          </div>
        </section>

        <section id="building" className="home-product" aria-labelledby="product-title">
          <div className="wrap">
            <div className="home-product-head">
              <div>
                <p className="status">In development</p>
                <h2 id="product-title">Anehla, a personal finance companion</h2>
              </div>
              <div>
                <p>
                  Our first product is being designed to help you understand your money, see what is
                  changing, and adjust your plans. It is more than a place to log expenses.
                </p>
                <Link to="/#waitlist" className="btn btn--light">Join the waitlist</Link>
              </div>
            </div>

            <div className="plan" data-slot="plan" role="img" aria-label="A savings plan runs steadily until rent goes up. The original plan carries on as a dashed line, while the real one drops, is talked through, and settles on a new course.">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M25 40C45 36 75 27 100 20" className="plan-old" />
                <path d="M0 45C8 42 16 45 25 40" className="plan-before flat" data-curve />
                <path d="M25 40C33 42 39 84 50 82S66 64 75 58 92 51 100 48" className="plan-new flat" data-curve />
              </svg>
              <i className="flat" style={{ left: '25%', top: '40%' }} />
              <i className="flat" style={{ left: '50%', top: '82%' }} />
              <i className="flat" style={{ left: '75%', top: '58%' }} />
              <span style={{ left: '25%', top: '40%' }} className="plan-label-rent">Rent goes up</span>
              <span className="plan-label-old">Original plan</span>
              <span className="plan-label-new">New plan</span>
            </div>
            <ol className="stages">
              {STAGES.map((stage) => (
                <li key={stage.name}>
                  <h3>{stage.name}</h3>
                  <p>{stage.text}</p>
                </li>
              ))}
            </ol>
            <p className="home-product-note">An example of how Anehla is meant to work. The product is still being built.</p>
          </div>
        </section>

        <section className="wrap home-explore" aria-labelledby="explore-title">
          <div className="home-explore-head">
            <h2 id="explore-title">What we’re exploring</h2>
            <p>Two early engineering projects, separate from the finance product. Neither has been deployed.</p>
          </div>
          <article>
            <div data-slot="solar"><SolarGrid /></div>
            <div>
              <p className="status">Exploring</p>
              <h3>Community solar grid</h3>
              <p>
                How could a community generate, store and share its own electricity? We are looking at
                solar, batteries, smart metering, billing and monitoring as one system.
              </p>
            </div>
          </article>
          <article>
            <div data-slot="drone"><Drone /></div>
            <div>
              <p className="status">Exploring</p>
              <h3>Drone delivery</h3>
              <p>
                What would it take to move goods reliably by air? We are studying the aircraft, flight
                control, navigation, route planning and coordination behind it.
              </p>
            </div>
          </article>
        </section>

        <section className="home-approach" aria-labelledby="approach-title">
          <div className="wrap">
            <h2 id="approach-title">How we work</h2>
            <ol>
              {STEPS.map((step) => (
                <li key={step.name}>
                  <Mark filled={step.filled} />
                  <h3>{step.name}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="home-vision" aria-labelledby="vision-title">
          <div className="wrap">
            <div>
              <h2 id="vision-title">Our vision</h2>
              <p className="home-vision-text">
                To build a global technology enterprise creating the systems, products, and ideas that
                define tomorrow.
              </p>
              <p className="home-vision-name">
                Our name comes from Alhena, a bright star in the constellation Gemini. Spell it
                backwards and you get Anehla.
              </p>
            </div>
            <div data-slot="gemini"><Gemini /></div>
          </div>
        </section>

        <section className="wrap home-join">
          <div id="waitlist">
            <h2>Be first to try Anehla</h2>
            <p>Join the waitlist for early access and occasional updates on the finance companion.</p>
            <WaitlistForm />
          </div>
          <div id="contact" className="home-contact">
            <h2>Work with us</h2>
            <p>For partnerships, collaborations and questions about any of our projects.</p>
            <a href="mailto:info@anehla.com" className="text-link">info@anehla.com</a>
          </div>
        </section>
      </main>
      </Stage>
      <Footer />
    </>
  )
}

export default HomePage
