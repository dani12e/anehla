
import Header from "../../components/Header/Header"
import Footer from "../../components/Footer/Footer"
import "./HowItWorksPage.css"

function HowItWorksPage() {
  return (
    <>
      <Header />
      <main className="how-page">
        <section className="how-hero" aria-labelledby="how-title">
          <div className="how-hero-content">
            <p className="how-eyebrow">HOW IT WORKS</p>
            <h1 id="how-title">Good ideas need a way forward.</h1>
            <p>
              Anehla moves from meaningful problems to useful products through a
              simple cycle of attention, action, and learning.
            </p>
          </div>
        </section>

        <section className="how-process" aria-labelledby="process-title">
          <div className="how-process-heading">
            <p className="how-eyebrow">THE PROCESS</p>
            <h2 id="process-title">Make it matter.<br /><em>Make it better.</em></h2>
          </div>
          <div className="process-list">
            <article className="process-item">
              <div className="process-number">01</div>
              <div><h3>Identify</h3><p>We start close to the problem. We listen, observe, and find the friction worth solving.</p></div>
              <span className="process-arrow" aria-hidden="true">↘</span>
            </article>
            <article className="process-item process-item-active">
              <div className="process-number">02</div>
              <div><h3>Build</h3><p>We turn insight into focused products that are clear to use and practical in the real world.</p></div>
              <span className="process-arrow" aria-hidden="true">↘</span>
            </article>
            <article className="process-item">
              <div className="process-number">03</div>
              <div><h3>Evolve</h3><p>We learn from use, measure what matters, and keep improving the work after launch.</p></div>
              <span className="process-arrow" aria-hidden="true">↗</span>
            </article>
          </div>
        </section>

        <section className="how-belief">
          <div><p className="how-eyebrow">OUR STANDARD</p><h2>Useful is a moving target.</h2></div>
          <p>We keep asking better questions. What changed? Who does this help? What would make it simpler? That curiosity is how products stay relevant after the first good idea.</p>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default HowItWorksPage
