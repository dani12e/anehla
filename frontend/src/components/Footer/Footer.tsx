import { Link } from 'react-router-dom'
import Mark from '../Mark/Mark'
import './Footer.css'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer-row">
        <div className="site-footer-brand">
          <Mark className="site-footer-mark" mono="#fff" />
          <p>Anehla Technologies</p>
        </div>

        <nav aria-label="Footer">
          <h2>Company</h2>
          <Link to="/#building">What we’re building</Link>
          <Link to="/about">About</Link>
          <Link to="/#waitlist">Join the waitlist</Link>
        </nav>

        <div>
          <h2>Connect</h2>
          <a href="mailto:info@anehla.com">info@anehla.com</a>
          <a href="https://www.linkedin.com/company/anehla-technologies-ltd/">LinkedIn</a>
          <a href="https://www.instagram.com/anehla_technologies/">Instagram</a>
        </div>
      </div>

      <div className="wrap site-footer-end">
        <span>© 2026 Anehla Technologies</span>
        <Link to="/privacy">Privacy policy</Link>
      </div>
    </footer>
  )
}

export default Footer
