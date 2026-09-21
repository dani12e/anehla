import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import "./Header.css";

function Header() {
  const [isHidden, setIsHidden] = useState(false);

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

  return (
    <header className={`header ${isHidden ? "hide" : ""}`}>
      {/* Logo as a link */}
      <NavLink to="/" className="logo-link">
        <img src="/Logo.png" alt="Anehla" className="logo" />
      </NavLink>

      {/* Navigation */}
      <nav className="nav">
        <NavLink to="/" className="nav-link" end>
          Home
        </NavLink>
        <NavLink to="/about" className="nav-link">
          About
        </NavLink>
        <NavLink to="/products" className="nav-link">
          Products
        </NavLink>
        <NavLink to="/how-it-works" className="nav-link">
          How it works
        </NavLink>
      </nav>
    </header>
  );
}

export default Header;