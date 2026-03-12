import { Link } from 'react-router-dom';
import { Armchair, Github, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-links">
          <Link to="/" className="footer-link">Dashboard</Link>
          <Link to="/furniture" className="footer-link">Catalog</Link>
          <a href="#" className="footer-link">Terms</a>
          <a href="#" className="footer-link">Privacy</a>
        </div>
        <div className="footer-copyright">
          &copy; {new Date().getFullYear()} FurnitureViz. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
