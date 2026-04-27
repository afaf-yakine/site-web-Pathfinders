// src/components/Sidebar.js
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navItems = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: '⬡', end: true },
    { to: '/admin/users', label: 'Users', icon: '👥' },
    { to: '/admin/internships', label: 'Internships', icon: '🎓' },
    { to: '/admin/assignments', label: 'Assignments', icon: '📋' },
  ],
  supervisor: [
    { to: '/supervisor', label: 'Dashboard', icon: '⬡', end: true },
    { to: '/supervisor/internships', label: 'Internships', icon: '🎓' },
    { to: '/supervisor/tasks', label: 'Tasks', icon: '✅' },
    { to: '/supervisor/attendance', label: 'Attendance', icon: '📅' },
  ],
  intern: [
    { to: '/intern', label: 'Dashboard', icon: '⬡', end: true },
    { to: '/intern/tasks', label: 'My Tasks', icon: '✅' },
  ],
};

export default function Sidebar() {
  const { userData, logout } = useAuth();
  const navigate = useNavigate();
  const role = userData?.role || 'intern';
  const items = navItems[role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleColors = { admin: '#ef4444', supervisor: '#f59e0b', intern: '#22c55e' };

  return (
    <aside style={{
      width: 220,
      minHeight: '100vh',
      background: 'var(--bg2)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 20, letterSpacing: -0.5 }}>
          Intern<span style={{ color: 'var(--accent)' }}>Hub</span>
        </div>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, flexShrink: 0
          }}>
            {userData?.displayName?.[0]?.toUpperCase() || userData?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userData?.displayName || userData?.email?.split('@')[0] || 'User'}
            </div>
            <div style={{
              fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5,
              color: roleColors[role] || 'var(--accent)'
            }}>{role}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px' }}>
        {items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              color: isActive ? '#fff' : 'var(--text2)',
              background: isActive ? 'var(--accent)' : 'transparent',
              marginBottom: 2,
              transition: 'all 0.15s',
              textDecoration: 'none',
            })}
          >
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={handleLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            width: '100%', padding: '10px 12px', borderRadius: 8,
            background: 'transparent', border: 'none', color: 'var(--text2)',
            fontSize: 14, fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--card2)'; e.currentTarget.style.color = 'var(--text)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text2)'; }}
        >
          <span>🚪</span> Logout
        </button>
      </div>
    </aside>
  );
}
