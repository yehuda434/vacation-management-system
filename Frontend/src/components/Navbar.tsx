import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Compass,
  Info,
  LogIn,
  LogOut,
  Palmtree,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const homePath = !user ? '/login' : isAdmin ? '/admin/vacations' : '/vacations';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={homePath} className="brand-logo">
          <span className="brand-icon" aria-hidden="true">
            <Palmtree size={22} />
          </span>
          <span className="brand-text">
            Horizon<span>Vacations</span>
          </span>
        </NavLink>

        <nav className="nav-links" aria-label="Main Navigation">
          {!user && (
            <>
              <NavLink to="/login" className="nav-link">
                <LogIn size={16} aria-hidden="true" />
                <span>Login</span>
              </NavLink>
              <NavLink to="/register" className="nav-link">
                <UserPlus size={16} aria-hidden="true" />
                <span>Register</span>
              </NavLink>
              <NavLink to="/about" className="nav-link">
                <Info size={16} aria-hidden="true" />
                <span>About</span>
              </NavLink>
            </>
          )}

          {user && !isAdmin && (
            <>
              <NavLink to="/vacations" className="nav-link">
                <Compass size={16} aria-hidden="true" />
                <span>Vacations</span>
              </NavLink>
              <NavLink to="/ai-recommendation" className="nav-link">
                <Sparkles size={16} aria-hidden="true" />
                <span>AI Recommendation</span>
              </NavLink>
              <NavLink to="/mcp" className="nav-link">
                <Bot size={16} aria-hidden="true" />
                <span>Ask MCP</span>
              </NavLink>
              <NavLink to="/about" className="nav-link">
                <Info size={16} aria-hidden="true" />
                <span>About</span>
              </NavLink>
            </>
          )}

          {user && isAdmin && (
            <>
              <NavLink to="/admin/vacations" end className="nav-link">
                <Compass size={16} aria-hidden="true" />
                <span>Manage Vacations</span>
              </NavLink>
              <NavLink to="/admin/vacations/new" className="nav-link">
                <PlusCircle size={16} aria-hidden="true" />
                <span>Add Vacation</span>
              </NavLink>
              <NavLink to="/admin/reports" className="nav-link">
                <BarChart3 size={16} aria-hidden="true" />
                <span>Vacations Report</span>
              </NavLink>
              <NavLink to="/ai-recommendation" className="nav-link">
                <Sparkles size={16} aria-hidden="true" />
                <span>AI Guide</span>
              </NavLink>
              <NavLink to="/mcp" className="nav-link">
                <Bot size={16} aria-hidden="true" />
                <span>Ask MCP</span>
              </NavLink>
              <NavLink to="/about" className="nav-link">
                <Info size={16} aria-hidden="true" />
                <span>About</span>
              </NavLink>
            </>
          )}
        </nav>

        {user && (
          <div className="nav-user-section">
            <div className="user-pill" title={user.email}>
              {isAdmin && (
                <span className="role-badge" aria-label="Administrator">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Admin
                </span>
              )}
              <span className="user-fullname">
                {user.firstName} {user.lastName}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-logout"
              aria-label="Log out"
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
