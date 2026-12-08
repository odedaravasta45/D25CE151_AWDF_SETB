import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Box, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar({ theme, onToggleTheme }) {
  const { customer, role, logout } = useAuth();
  const navigate = useNavigate();
  const home = role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : customer ? '/my-parcels' : '/';

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="topbar">
      <Link to={home} className="brand" aria-label="SwiftParcel home">
        <span className="brand-mark"><Box size={20} strokeWidth={2.5} /></span>
        <span>swift<span>parcel</span></span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        {customer ? (
          <>
            {role === 'customer' && (
              <>
                <NavLink to="/my-parcels">My deliveries</NavLink>
                <NavLink to="/book">Book a parcel</NavLink>
              </>
            )}
            {role === 'agent' && <NavLink to="/agent">Agent dashboard <ArrowUpRight size={14} /></NavLink>}
            {role === 'admin' && <NavLink to="/admin">Admin dashboard <ArrowUpRight size={14} /></NavLink>}
          </>
        ) : (
          <Link to="/#how-it-works">How it works</Link>
        )}
      </nav>
      <div className="nav-actions">
        <button
          className="icon-button theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-pressed={theme === 'dark'}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        {customer ? (
          <>
            <span className="user-chip"><span className="avatar">{customer.name?.[0]?.toUpperCase()}</span><span className="user-name">{customer.name}</span></span>
            <button className="icon-button" onClick={handleLogout} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
          </>
        ) : (
          <Link className="nav-login" to="/">Sign in <ArrowUpRight size={15} /></Link>
        )}
      </div>
    </header>
  );
}
