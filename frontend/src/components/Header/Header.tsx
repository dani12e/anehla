import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Mark from '../Mark/Mark'
import './Header.css'

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const close = () => setIsMenuOpen(false)

  useEffect(() => {
    if (!isMenuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMenuOpen])

  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Link to="/" className="brand" onClick={close}>
          <Mark className="brand-mark" />
          <span>Anehla Technologies</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={isMenuOpen}
          aria-controls="site-nav"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? 'Close' : 'Menu'}
        </button>

        <nav id="site-nav" className={`site-nav ${isMenuOpen ? 'is-open' : ''}`} aria-label="Main">
          <Link to="/#building" onClick={close}>What we’re building</Link>
          <NavLink to="/about" onClick={close}>About</NavLink>
          <Link to="/#contact" onClick={close}>Contact</Link>
          <Link to="/#waitlist" className="btn" onClick={close}>Join the waitlist</Link>
        </nav>
      </div>
    </header>
  )
}

export default Header
