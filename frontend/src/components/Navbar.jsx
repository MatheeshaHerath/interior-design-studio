import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Plus, LogOut, Armchair, Package } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        FurnitureViz
      </Link>
      <ul className="navbar-nav">
        <li><Link to="/" className={`nav-link ${isActive('/')}`}><LayoutDashboard size={14} /><span>Dashboard</span></Link></li>
        <li><Link to="/furniture" className={`nav-link ${isActive('/furniture')}`}><Package size={14} /><span>Catalog</span></Link></li>
        <li><Link to="/design/new" className={`nav-link ${isActive('/design/new')}`}><Plus size={14} /><span>New Design</span></Link></li>
        <li><div className="nav-divider" /></li>
        <li>
          <div className="navbar-user">
            <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
            <span className="user-name">{user.name}</span>
          </div>
        </li>
        <li>
          <button onClick={handleLogout} className="nav-link" title="Sign out"><LogOut size={14} /></button>
        </li>
      </ul>
    </nav>
  );
}
