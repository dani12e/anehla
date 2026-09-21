import { useState } from "react";
import type { FormEvent } from "react";
import { NavLink } from "react-router-dom";
import Header from "../../components/Header/Header";
import "./HomePage.css";
import Footer from "../../components/Footer/Footer";

function HomePage() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  const handleWaitlistSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmissionError("");
    const form = event.currentTarget;

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
    if (!accessKey) {
      setSubmissionError("The waitlist is not configured yet. Please try again later.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData(form);
      formData.append("access_key", accessKey);
      formData.append("subject", "New Anehla waitlist submission");

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });
      const result: { success?: boolean; message?: string } = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "We could not submit your request.");
      }

      form.reset();
      setIsSubmitted(true);
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : "We could not submit your request. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="home-page">
      <section className="Header-section">
        <Header />
      </section>

      {/* =========================
          HERO
      ========================= */}

      <section className="Hero-section" id="home">

        <div className="hero-background"></div>

        <img
          src="/images/Alhena.png"
          alt=""
          className="floating-star"
        />

        <div className="hero-text">

          <p className="hero-eyebrow">
            ANEHLA TECHNOLOGIES
          </p>

          <h1 className="hero-main-text">
            Building the Infrastructure
            <br />
            for Tomorrow's Value
          </h1>

          <p className="hero-sub-text">
            A technology enterprise building intelligent products and
            solutions for a changing world.
          </p>

          <div className="hero-actions">
            <a href="#product" className="hero-button">
              Explore Anehla
            </a>

            <a href="#about" className="hero-secondary-button">
              Discover more
            </a>
          </div>

        </div>

        <div className="hero-scroll">
          <span>Scroll to explore</span>
          <div className="scroll-line"></div>
        </div>

      </section>


      {/* =========================
          THE IDEA
      ========================= */}

      <section className="Idea-section" id="about">

        <div className="section-container">

          <div className="section-label">
            <span>01</span>
            <span>THE IDEA</span>
          </div>

          <div className="idea-content">

            <div className="idea-heading">
              <h2>
                We build
                <span> what comes next.</span>
              </h2>
            </div>

            <div className="idea-description">

              <p>
                Anehla Technologies is a technology enterprise focused on
                building intelligent products and solutions that solve
                real-world problems and create meaningful value.
              </p>

              <p>
                We combine technology, innovation, and strategic thinking
                to create products designed for the needs of today while
                preparing for the opportunities of tomorrow.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          APPROACH
      ========================= */}

      <section className="Approach-section">

        <div className="section-container">

          <div className="section-label">
            <span>02</span>
            <span>OUR APPROACH</span>
          </div>

          <div className="approach-header">

            <h2>
              From problems
              <br />
              <span>to possibilities.</span>
            </h2>

            <p>
              We don't build technology for technology's sake.
              We identify meaningful problems, build practical solutions,
              and evolve them as the world changes.
            </p>

          </div>


          <div className="approach-grid">

            <article className="approach-card">

              <div className="card-number">
                01
              </div>

              <div className="card-icon">
                ◇
              </div>

              <h3>
                Identify
              </h3>

              <p>
                Find problems that matter and understand the people,
                businesses, and environments affected by them.
              </p>

            </article>


            <article className="approach-card featured-card">

              <div className="card-number">
                02
              </div>

              <div className="card-icon">
                ✦
              </div>

              <h3>
                Build
              </h3>

              <p>
                Turn ideas into intelligent products and solutions
                that are useful, accessible, and built to create value.
              </p>

            </article>


            <article className="approach-card">

              <div className="card-number">
                03
              </div>

              <div className="card-icon">
                ↗
              </div>

              <h3>
                Evolve
              </h3>

              <p>
                Continue learning, adapting, and improving as technology,
                markets, and people's needs change.
              </p>

            </article>

          </div>

        </div>

      </section>


      {/* =========================
          PRODUCT
      ========================= */}

      <section className="Product-section" id="product">

        <div className="section-container">

          <div className="section-label">
            <span>03</span>
            <span>OUR FIRST PRODUCT</span>
          </div>


          <div className="product-content">

            <div className="product-info">

              <p className="product-overline">
                ANEHLA
              </p>

              <h2>
                Your money is personal.
                <span>Your plan should be too.</span>
              </h2>

              <p className="product-description">
                Anehla is a personal finance companion designed to help
                people understand their finances, recognize what's
                changing, and make more informed decisions.
              </p>

              <div className="product-features">

                <div className="product-feature">
                  <span>01</span>
                  <p>Understand your finances</p>
                </div>

                <div className="product-feature">
                  <span>02</span>
                  <p>Discover meaningful changes</p>
                </div>

                <div className="product-feature">
                  <span>03</span>
                  <p>Adapt as your circumstances change</p>
                </div>

              </div>

              <a href="#product-loop" className="product-button">
                Discover Anehla
                <span>→</span>
              </a>

            </div>


            <div className="product-visual">

              <div className="glow-orb"></div>

              <div className="phone-shadow"></div>

              <div className="phone">

                <div className="phone-screen">

                  <div className="phone-header">
                    <span>ANEHLA</span>
                    <span>•••</span>
                  </div>

                  <div className="phone-greeting">
                    Good morning
                  </div>

                  <div className="phone-balance-label">
                    Available balance
                  </div>

                  <div className="phone-balance">
                    ₦24,500
                  </div>

                  <div className="phone-chart">
                    <div></div>
                    <div></div>
                    <div></div>
                    <div></div>
                    <div></div>
                    <div></div>
                  </div>

                  <div className="phone-insight">

                    <div className="insight-dot">
                      ✦
                    </div>

                    <div>
                      <strong>
                        Anehla noticed something
                      </strong>

                      <small>
                        Your spending pattern changed.
                      </small>
                    </div>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          PRODUCT LOOP
      ========================= */}

      <section className="Product-loop-section" id="product-loop">

        <div className="section-container">

          <div className="section-label">
            <span>04</span>
            <span>THE ANEHLA LOOP</span>
          </div>


          <div className="loop-heading">

            <h2>
              More than
              <span> tracking.</span>
            </h2>

            <p>
              Anehla is designed around an ongoing relationship with
              your finances rather than a one-time snapshot.
            </p>

          </div>


          <div className="loop">

            <div className="loop-item">

              <div className="loop-number">
                01
              </div>

              <div className="loop-line"></div>

              <h3>
                Understand
              </h3>

              <p>
                See what is happening with your money.
              </p>

            </div>


            <div className="loop-item">

              <div className="loop-number">
                02
              </div>

              <div className="loop-line"></div>

              <h3>
                Notice
              </h3>

              <p>
                Recognize changes and patterns that matter.
              </p>

            </div>


            <div className="loop-item">

              <div className="loop-number">
                03
              </div>

              <div className="loop-line"></div>

              <h3>
                Talk
              </h3>

              <p>
                Explore your situation through conversation.
              </p>

            </div>


            <div className="loop-item">

              <div className="loop-number">
                04
              </div>

              <div className="loop-line"></div>

              <h3>
                Adapt
              </h3>

              <p>
                Adjust your plans as your circumstances evolve.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          PRODUCT SHOWCASE
      ========================= */}

      <section className="Showcase-section">

        <div className="section-container">

          <div className="section-label">
            <span>05</span>
            <span>INSIDE ANEHLA</span>
          </div>


          <div className="showcase-heading">

            <h2>
              Intelligence that
              <span> moves with you.</span>
            </h2>

            <p>
              Anehla brings your financial information, insights,
              and conversations together in one experience.
            </p>

          </div>


          <div className="showcase-grid">

            <div className="showcase-card dashboard-card">

              <div className="showcase-card-header">
                <span>01</span>
                <span>DASHBOARD</span>
              </div>

              <div className="fake-dashboard">

                <div className="fake-balance">
                  <small>Total balance</small>
                  <strong>₦184,200</strong>
                </div>

                <div className="fake-bars">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

              </div>

            </div>


            <div className="showcase-card insight-card">

              <div className="showcase-card-header">
                <span>02</span>
                <span>INSIGHT</span>
              </div>

              <div className="insight-display">

                <div className="large-star">
                  ✦
                </div>

                <h3>
                  Anehla noticed something.
                </h3>

                <p>
                  Your spending has changed this month.
                </p>

                <button>
                  Explore insight →
                </button>

              </div>

            </div>


            <div className="showcase-card chat-card">

              <div className="showcase-card-header">
                <span>03</span>
                <span>COMPANION</span>
              </div>

              <div className="fake-chat">

                <div className="chat-message">
                  What changed with my spending?
                </div>

                <div className="chat-message response">
                  Let's take a look at what changed
                  and what it means for your plan.
                </div>

                <div className="chat-input">
                  Talk to Anehla...
                  <span>↑</span>
                </div>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          FUTURE / ENTERPRISE
      ========================= */}

      <section className="Future-section">

        <div className="section-container">

          <div className="section-label">
            <span>06</span>
            <span>BEYOND ONE PRODUCT</span>
          </div>


          <div className="future-content">

            <div className="future-heading">

              <h2>
                Anehla is
                <span> just beginning.</span>
              </h2>

            </div>


            <div className="future-description">

              <p>
                Anehla Technologies is being built as a growing
                technology enterprise, not around a single product.
              </p>

              <p>
                Anehla is our first product. As we grow, so will
                the ideas, technologies, and solutions built under
                the Anehla Technologies ecosystem.
              </p>

            </div>

          </div>


          <div className="portfolio">

            <div className="portfolio-card active">

              <div className="portfolio-status">
                FIRST PRODUCT
              </div>

              <div className="portfolio-logo">
                A
              </div>

              <h3>
                Anehla
              </h3>

              <p>
                Personal finance intelligence
              </p>

              <span className="portfolio-badge">
                IN DEVELOPMENT
              </span>

            </div>


            <div className="portfolio-card future-card">

              <div className="portfolio-status">
                FUTURE
              </div>

              <div className="future-symbol">
                ✦
              </div>

              <h3>
                More to come.
              </h3>

              <p>
                New products and solutions
                are part of the journey.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* =========================
          WAITLIST
      ========================= */}

      <section className="Waitlist-section" id="waitlist">

        <div className="waitlist-container">

          <div className="waitlist-copy">
            <p className="section-label">
              <span>07</span>
              <span>EARLY ACCESS</span>
            </p>

            <h2>
              Be there when
              <span> Anehla arrives.</span>
            </h2>

            <p>
              Join the waitlist for early access to Anehla, product updates,
              and a closer look at what we are building.
            </p>

            <div className="waitlist-note">
              <span>✦</span>
              <span>No noise. Only meaningful updates.</span>
            </div>

          </div>

          <div className="waitlist-panel">
            {isSubmitted ? (
              <div className="waitlist-success" role="status">
                <div className="success-mark">✓</div>
                <p className="form-overline">YOU'RE ON THE LIST</p>
                <h3>We'll keep you close.</h3>
                <p>
                  Thanks for joining us. We will be in touch when Anehla is
                  ready for its first conversations.
                </p>
              </div>
            ) : (
              <form className="waitlist-form" onSubmit={handleWaitlistSubmit}>
                <div className="form-heading">
                  <p className="form-overline">JOIN THE WAITLIST</p>
                  <h3>Get there early.</h3>
                </div>

                <label htmlFor="waitlist-name">Your name</label>
                <input
                  id="waitlist-name"
                  name="name"
                  type="text"
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                  required
                />

                <label htmlFor="waitlist-email">Email address</label>
                <input
                  id="waitlist-email"
                  name="email"
                  type="email"
                  placeholder="ada@example.com"
                  autoComplete="email"
                  required
                />

                <label htmlFor="waitlist-interest">I am interested in</label>
                <select id="waitlist-interest" name="interest" defaultValue="">
                  <option value="" disabled>Select an option</option>
                  <option value="personal-finance">Personal finance</option>
                  <option value="partnerships">Partnerships</option>
                  <option value="following-anehla">Following Anehla</option>
                </select>

                <button type="submit" className="waitlist-submit" disabled={isSubmitting}>
                  {isSubmitting ? "Joining the waitlist…" : "Join the waitlist"}
                  <span>→</span>
                </button>

                {submissionError && (
                  <p className="form-error" role="alert">
                    {submissionError}
                  </p>
                )}

                <p className="form-privacy">
                  By joining the waitlist, you agree to our <NavLink to="/privacy">Privacy Policy</NavLink> and consent to receiving updates about Anehla.
                </p>
              </form>
            )}
          </div>

        </div>

      </section>


      {/* =========================
          FINAL CTA
      ========================= */}

      <section className="Final-section">

        <div className="final-stars"></div>

        <div className="final-content">

          <p className="final-overline">
            ANEHLA TECHNOLOGIES
          </p>

          <h2>
            The future doesn't
            <span> build itself.</span>
          </h2>

          <p>
            We're building what comes next.
          </p>

          <a href="#product" className="final-button">
            Explore what we're building
            <span>→</span>
          </a>

        </div>

      </section>


      {/* =========================
          FOOTER
      ========================= */}
      <Footer />
    

    </main>
  );
}

export default HomePage;
