import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { normalizeRole, useAuth } from '../../context/AuthContext';

export default function DashboardPlaceholder({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-bg)',
        padding: '32px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div className="card" style={{ maxWidth: '520px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={24} color="var(--color-primary)" />
            <h1 style={{ fontSize: '20px' }}>{title}</h1>
          </div>
          <span className="badge badge-info">{normalizeRole(user?.role) || 'USER'}</span>
        </div>

        <div style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
          <p>
            Signed in as <strong>{user?.name}</strong> ({user?.email})
          </p>
          <p style={{ marginTop: '4px' }}>User ID: {user?.userId}</p>
        </div>

        <button type="button" className="btn btn-secondary" onClick={handleLogout}>
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
