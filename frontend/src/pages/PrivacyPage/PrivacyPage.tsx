import Footer from "../../components/Footer/Footer";
import Header from "../../components/Header/Header";
import "./PrivacyPage.css";

function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="privacy-page">
        <section className="privacy-hero" aria-labelledby="privacy-title">
          <div className="privacy-hero-glow" aria-hidden="true" />
          <div className="privacy-hero-content">
            <p className="privacy-eyebrow">ANEHLA TECHNOLOGIES</p>
            <h1 id="privacy-title">Privacy Policy</h1>
            <p>
              This policy explains how Anehla Technologies handles personal information when you visit this marketing website or join the Anehla waitlist.
            </p>
            <p className="privacy-updated">Last updated: September 21, 2026</p>
          </div>
        </section>

        <section className="privacy-content" aria-label="Privacy Policy details">
          <div className="privacy-content-inner">
            <div className="privacy-introduction">
              <p className="privacy-eyebrow">YOUR PRIVACY</p>
              <p>
                Anehla Technologies is a technology enterprise building intelligent products and technologies that turn complexity into opportunity. This policy applies to this website and its waitlist while the Anehla product is in development.
              </p>
            </div>

            <div className="privacy-sections">
              <section>
                <h2>Information we collect</h2>
                <p>We collect information you choose to provide through the waitlist, including your name and email address. If you select an area of interest, we also collect that selection.</p>
              </section>

              <section>
                <h2>How we use information</h2>
                <p>We use waitlist information to manage interest in Anehla, share product updates, and understand the interests represented by the waitlist. We may also use it to respond to a request you send us.</p>
              </section>

              <section>
                <h2>Waitlist information</h2>
                <p>Joining the waitlist is optional. By joining, you consent to receiving updates about Anehla. You can ask us to stop sending updates at any time by contacting us at <a href="mailto:info@anehla.com">info@anehla.com</a>.</p>
              </section>

              <section>
                <h2>Cookies and similar technologies</h2>
                <p>We do not currently use analytics, advertising trackers, or other non-essential cookies on this marketing website. If this changes, we will update this policy and provide any notice or choices required for those technologies.</p>
              </section>

              <section>
                <h2>Data sharing</h2>
                <p>We do not sell personal information. Waitlist submissions are transmitted through Web3Forms to enable delivery of the submission. We may also share information where required by applicable law or to protect the rights, safety, or property of Anehla Technologies and others.</p>
              </section>

              <section>
                <h2>Data retention</h2>
                <p>We retain waitlist information for as long as it is reasonably needed for the purposes described in this policy, unless a longer period is required by law. We may delete or de-identify information when it is no longer needed.</p>
              </section>

              <section>
                <h2>Data security</h2>
                <p>We take reasonable steps designed to protect personal information. No method of transmission over the internet or electronic storage is completely secure, so we cannot guarantee absolute security.</p>
              </section>

              <section>
                <h2>Your rights</h2>
                <p>Depending on where you live, you may have rights to request access to, correction of, deletion of, or restriction of processing of your personal information, or to object to certain processing. To make a request, contact us at <a href="mailto:info@anehla.com">info@anehla.com</a>.</p>
              </section>

              <section>
                <h2>Children&apos;s privacy</h2>
                <p>This marketing website is not directed to children. If you believe a child has provided personal information through the waitlist, please contact us at <a href="mailto:info@anehla.com">info@anehla.com</a> so we can review the request.</p>
              </section>

              <section>
                <h2>Changes to this policy</h2>
                <p>We may update this policy as the website and our practices develop. We will post the revised policy on this page and update the date above.</p>
              </section>

              <section>
                <h2>Contact information</h2>
                <p>For privacy questions or requests, contact:</p>
                <address>
                  Anehla Technologies<br />
                  <a href="mailto:info@anehla.com">info@anehla.com</a><br />
                  {/* [COMPANY ADDRESS] */}
                </address>
              </section>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default PrivacyPage;
