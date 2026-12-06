import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { normalizeRole, useAuth } from '../context/AuthContext';
import './Layout.css';

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function getStatusBadgeClass(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'ACTIVE' || s === 'COMPLETED' || s === 'SUBMITTED' || s === 'PASSED') {
    return 'badge badge-success';
  }
  if (s === 'UPCOMING' || s === 'IN_PROGRESS' || s === 'STARTED') {
    return 'badge badge-info';
  }
  if (s === 'DRAFT' || s === 'PENDING') {
    return 'badge badge-warning';
  }
  if (s === 'CLOSED' || s === 'CANCELLED' || s === 'FAILED') {
    return 'badge badge-danger';
  }
  return 'badge badge-info';
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = normalizeRole(user?.role);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <Link to={role === 'ADMIN' ? '/admin' : '/student'} className="topbar-brand">
          <span className="topbar-brand-icon">
            <ShieldCheck size={20} />
          </span>
          <span>ExamSphere</span>
        </Link>

        <div className="topbar-right">
          <div className="topbar-user">
            <span className="topbar-user-name">{user?.name}</span>
            <span className="badge badge-info">{role || 'USER'}</span>
          </div>
          <button type="button" className="topbar-logout" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="app-main">{children}</main>
    </div>
  );
}
