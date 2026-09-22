import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import "./Header.css";

function Header() {
  const [isHidden, setIsHidden] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let lastScroll = 0;

    const handleScroll = () => {
      const currentScroll = window.scrollY;

      if (currentScroll <= 0) {
        setIsHidden(false);
        return;
      }

      if (currentScroll > lastScroll && currentScroll > 80) {
        // Scrolling down → hide
        setIsHidden(true);
      } else {
        // Scrolling up → show
        setIsHidden(false);
      }

      lastScroll = currentScroll;
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className={`header ${isHidden && !isMenuOpen ? "hide" : ""}`}>
      {/* Logo as a link */}
      <NavLink to="/" className="logo-link" onClick={() => setIsMenuOpen(false)}>
        <img src="/Logo.png" alt="Anehla" className="logo" />
      </NavLink>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={isMenuOpen}
        aria-controls="primary-navigation"
        aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setIsMenuOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>

      {/* Navigation */}
      <nav id="primary-navigation" className={`nav ${isMenuOpen ? "is-open" : ""}`}>
        <NavLink to="/" className="nav-link" end onClick={() => setIsMenuOpen(false)}>
          Home
        </NavLink>
        <NavLink to="/about" className="nav-link" onClick={() => setIsMenuOpen(false)}>
          About
        </NavLink>
        <NavLink to="/products" className="nav-link" onClick={() => setIsMenuOpen(false)}>
          Products
        </NavLink>
        <NavLink to="/how-it-works" className="nav-link" onClick={() => setIsMenuOpen(false)}>
          How it works
        </NavLink>
      </nav>
    </header>
  );
}

export default Header;
