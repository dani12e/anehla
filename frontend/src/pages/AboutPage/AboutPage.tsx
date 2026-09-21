import { useEffect, useState } from "react"
import Footer from "../../components/Footer/Footer"
import Header from "../../components/Header/Header"
import "./AboutPage.css"

function AboutPage() {
  const [activeMessage, setActiveMessage] = useState<"mission" | "vision">("mission")

  useEffect(() => {
    
    const messageTimer = window.setInterval(() => {
      setActiveMessage((currentMessage) => currentMessage === "mission" ? "vision" : "mission")
    }, 6000)

    return () => window.clearInterval(messageTimer)
  }, [])

  return (
    <>
      <Header />
      <main className="about-page">
        <section className="about-hero" aria-labelledby="about-title">
          <div className="about-hero-glow" />
          <div className="about-hero-content">
            <p className="about-eyebrow">ABOUT ANEHLA / 2026</p>
            <h1 id="about-title">Building what comes next.</h1>
            <p className="about-intro">
              We create intelligent products and durable systems for a world that is
              moving faster than its infrastructure.
            </p>

            <div className="about-message" aria-live="polite">
              <div className="about-message-index" aria-hidden="true">
                <span className={activeMessage === "mission" ? "is-active" : ""}>01</span>
                <span className={activeMessage === "vision" ? "is-active" : ""}>02</span>
              </div>
              <div className="about-message-copy" key={activeMessage}>
                <p className="about-message-label">{activeMessage === "mission" ? "Our mission" : "Our vision"}</p>
                <h2>{activeMessage === "mission" ? "Turn complexity into opportunity." : "Define the systems of tomorrow."}</h2>
                <p>
                  {activeMessage === "mission"
                    ? "We build intelligent products and technologies that make ambitious ideas easier to understand, use, and scale."
                    : "To build a global technology enterprise creating the systems, products, and ideas that shape a more capable future."}
                </p>
              </div>
            </div>

            <div className="about-progress" aria-label={`Showing ${activeMessage}`}>
              <span className={activeMessage === "mission" ? "is-active" : ""} />
              <span className={activeMessage === "vision" ? "is-active" : ""} />
            </div>
          </div>
        </section>

        <section className="about-principles" aria-label="Anehla principles">
          <p className="about-eyebrow">THE ANEHLA APPROACH</p>
          <div className="principles-grid">
            <article>
              <span>01</span>
              <h2>Clarity over noise.</h2>
              <p>We make the difficult feel legible, so better decisions can happen sooner.</p>
            </article>
            <article>
              <span>02</span>
              <h2>Useful by design.</h2>
              <p>Every idea earns its place by creating real value for the people who use it.</p>
            </article>
            <article>
              <span>03</span>
              <h2>Built to endure.</h2>
              <p>We think beyond the launch, shaping products ready for their next chapter.</p>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default AboutPage
