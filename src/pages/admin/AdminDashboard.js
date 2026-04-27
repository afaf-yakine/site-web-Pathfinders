// src/pages/admin/AdminDashboard.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Layout from '../../components/Layout';

export default function AdminDashboard() {
  const [counts, setCounts] = useState({ admin: 0, supervisor: 0, intern: 0 });
  const [internshipCount, setInternshipCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [usersSnap, internSnap, assignSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'internships')),
        getDocs(collection(db, 'internship_assignments')),
      ]);
      const c = { admin: 0, supervisor: 0, intern: 0 };
      usersSnap.forEach(d => { const r = d.data().role; if (c[r] !== undefined) c[r]++; });
      setCounts(c);
      setInternshipCount(internSnap.size);
      setAssignmentCount(assignSnap.size);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <Layout><div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} /></div></Layout>;

  const total = counts.admin + counts.supervisor + counts.intern;

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 32 }}>
          <div className="page-title">Admin Dashboard</div>
          <div className="page-subtitle">Platform overview and management</div>
        </div>

        {/* User Stats */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text2)', marginBottom: 12 }}>
            Users by Role
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Users', value: total, icon: '👥', color: 'var(--accent)' },
              { label: 'Admins', value: counts.admin, icon: '🛡️', color: 'var(--red)' },
              { label: 'Supervisors', value: counts.supervisor, icon: '👔', color: 'var(--yellow)' },
              { label: 'Interns', value: counts.intern, icon: '🎓', color: 'var(--green)' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ borderLeft: `3px solid ${s.color}` }}>
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Role breakdown visual */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16, marginBottom: 16 }}>User Distribution</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
            {[
              { label: 'Admin', count: counts.admin, color: '#ef4444' },
              { label: 'Supervisor', count: counts.supervisor, color: '#f59e0b' },
              { label: 'Intern', count: counts.intern, color: '#22c55e' },
            ].map(r => (
              <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: r.color }} />
                <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                  <strong style={{ color: 'var(--text)' }}>{r.count}</strong> {r.label}{r.count !== 1 ? 's' : ''}
                </span>
              </div>
            ))}
          </div>
          {total > 0 && (
            <div style={{ height: 10, borderRadius: 5, overflow: 'hidden', background: 'var(--bg3)', display: 'flex' }}>
              {[
                { count: counts.admin, color: '#ef4444' },
                { count: counts.supervisor, color: '#f59e0b' },
                { count: counts.intern, color: '#22c55e' },
              ].map((r, i) => (
                r.count > 0 && (
                  <div key={i} style={{
                    width: `${(r.count / total) * 100}%`,
                    background: r.color,
                    transition: 'width 0.5s ease',
                  }} />
                )
              ))}
            </div>
          )}
        </div>

        {/* Other stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {[
            { label: 'Internships', value: internshipCount, icon: '🎓', color: 'var(--cyan)' },
            { label: 'Assignments', value: assignmentCount, icon: '📋', color: 'var(--accent3)' },
          ].map(s => (
            <div key={s.label} className="stat-card" style={{ borderLeft: `3px solid ${s.color}` }}>
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
