import { Link } from 'react-router-dom'
import Footer from '../../components/Footer/Footer'
import Header from '../../components/Header/Header'
import Orrery from '../../components/Orrery/Orrery'
import Workshop from '../../components/Workshop/Workshop'
import './AboutPage.css'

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

export default AboutPage
