
import Header from "../../components/Header/Header"
import Footer from "../../components/Footer/Footer"
import "./ProductsPage.css"

function ProductsPage() {
  return (
    <>
      <Header />
      <main className="products-page">
        <section className="products-hero" aria-labelledby="products-title">
          <div className="products-hero-orbit" aria-hidden="true" />
          <div className="products-hero-content">
            <p className="products-eyebrow">01 / OUR PRODUCTS</p>
            <h1 id="products-title">Technology with a human pulse.</h1>
            <p className="products-lede">
              We make intelligent tools that turn the complexity of everyday life
              into decisions people can feel good about.
            </p>
            <a className="products-link" href="#anehla">Meet Anehla <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <section className="product-feature-section" id="anehla" aria-labelledby="anehla-product-title">
          <div className="product-feature-intro">
            <p className="products-eyebrow">ANEHLA / PERSONAL FINANCE</p>
            <h2 id="anehla-product-title">Your money is personal. Your plan should be too.</h2>
            <p>
              Anehla is a personal finance companion designed to help people
              understand what is happening with their money, recognise change early,
              and make more informed decisions.
            </p>
            <span className="product-status">In development <i /></span>
          </div>

          <div className="product-signal" aria-label="Anehla product preview">
            <div className="signal-topline"><span>ANEHLA / OVERVIEW</span><span>04.26</span></div>
            <div className="signal-balance">
              <span>Available this month</span>
              <strong>$2,840.00</strong>
              <small><b>+12.8%</b> from last month</small>
            </div>
            <div className="signal-bars" aria-hidden="true">
              <span /><span /><span /><span /><span /><span /><span />
            </div>
            <div className="signal-bottomline"><span>Spending clarity</span><strong>On track</strong></div>
          </div>
        </section>

        <section className="product-pillars" aria-labelledby="pillars-title">
          <div className="product-section-heading">
            <p className="products-eyebrow">WHAT WE VALUE</p>
            <h2 id="pillars-title">Less guesswork.<br /><em>More direction.</em></h2>
          </div>
          <div className="pillars-grid">
            <article><span>01</span><h3>Understand</h3><p>See your financial picture clearly without needing a spreadsheet degree.</p></article>
            <article><span>02</span><h3>Recognise</h3><p>Notice patterns and changes while there is still time to respond.</p></article>
            <article><span>03</span><h3>Decide</h3><p>Move forward with context, confidence, and a plan that fits your life.</p></article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default ProductsPage
