import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { email, isAdmin, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return null;
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/objetos" className="navbar-brand">
          <span className="brand-mark" aria-hidden="true">
            AP
          </span>
          <span>Achados e Perdidos</span>
        </Link>

        <nav className="navbar-links" aria-label="Navegação principal">
          <NavLink
            to="/objetos"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            {isAdmin ? 'Gerenciar Objetos' : 'Objetos Disponíveis'}
          </NavLink>

          {isAdmin && (
            <NavLink
              to="/objetos/novo"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Cadastrar Objeto
            </NavLink>
          )}
        </nav>

        <div className="navbar-user">
          <div className="user-meta">
            <span className="user-email">{email}</span>
            <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-usuario'}`}>
              {isAdmin ? 'ADMIN' : 'USUARIO'}
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
