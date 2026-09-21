import { NavLink } from 'react-router-dom';
import './Footer.css';
function Footer() {
    return (
        <>
            <footer className="Footer-section">

                <div className="footer-container">

                    <div className="footer-brand">

                        <div className="footer-logo">
                            Anehla
                        </div>

                        <p>
                            Building the infrastructure
                            for tomorrow's value.
                        </p>

                    </div>


                    <div className="footer-links">

                        <div>
                            <h4>
                                Company
                            </h4>

                            <NavLink to="/" end>
                                Home
                            </NavLink>

                            <NavLink to="/about">
                                About
                            </NavLink>

                            <NavLink to="/products">
                                Products
                            </NavLink>

                            <NavLink to="/how-it-works">
                                How-It-Works
                            </NavLink>

                            <NavLink to="/privacy">
                                Privacy Policy
                            </NavLink>
                        </div>


                        <div>
                            <h4>
                                Connect
                            </h4>

                            <a href="https://www.linkedin.com/company/anehla-technologies-ltd/">
                                LinkedIn
                            </a>

                            <a href="https://www.instagram.com/anehla_technologies/">
                                Instagram
                            </a>
                        </div>

                    </div>

                </div>


                <div className="footer-bottom">

                    <span>
                        © 2026 Anehla Technologies
                    </span>

                    <span>
                        Built for what comes next.
                    </span>

                </div>

            </footer>
        </>
    )
}

export default Footer
