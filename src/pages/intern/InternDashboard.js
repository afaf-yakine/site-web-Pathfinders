// src/pages/intern/InternDashboard.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

export default function InternDashboard() {
  const { userData } = useAuth();
  const [stats, setStats] = useState({ total: 0, active: 0, completed: 0 });
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData?.uid) return;
    async function load() {
      const [taskSnap, assignSnap] = await Promise.all([
        getDocs(query(collection(db, 'task_assignments'), where('internId', '==', userData.uid))),
        getDocs(query(collection(db, 'internship_assignments'), where('internId', '==', userData.uid))),
      ]);
      const tasks = taskSnap.docs.map(d => d.data());
      setStats({
        total: tasks.length,
        active: tasks.filter(t => t.status === 'active').length,
        completed: tasks.filter(t => t.status === 'completed').length,
      });
      if (!assignSnap.empty) setInternship(assignSnap.docs[0].data());
      setLoading(false);
    }
    load();
  }, [userData]);

  if (loading) return <Layout><div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} /></div></Layout>;

  const pct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 32 }}>
          <div className="page-title">Hello, {userData?.displayName?.split(' ')[0] || 'Intern'} 👋</div>
          <div className="page-subtitle">Track your internship progress</div>
        </div>

        {internship && (
          <div className="card" style={{ marginBottom: 20, borderLeft: '3px solid var(--accent)' }}>
            <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text2)', marginBottom: 6 }}>Current Internship</div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 20, fontWeight: 700 }}>{internship.internshipTitle}</div>
            <span className={`badge ${internship.status === 'active' ? 'badge-green' : 'badge-cyan'}`} style={{ marginTop: 8, display: 'inline-flex' }}>{internship.status}</span>
          </div>
        )}

        {/* Task progress */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16 }}>Task Progress</div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 28, fontWeight: 800 }}>
              <span style={{ color: 'var(--accent)' }}>{stats.active}</span>
              <span style={{ color: 'var(--text2)', fontSize: 18 }}>/</span>
              <span>{stats.total}</span>
            </div>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>
            {stats.active} active · {stats.completed} completed
          </div>
          <div style={{ height: 8, background: 'var(--bg3)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 4,
              background: 'linear-gradient(90deg, var(--accent), var(--cyan))',
              width: `${pct}%`,
              transition: 'width 0.5s ease',
            }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 8, textAlign: 'right' }}>{pct}% complete</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          {[
            { label: 'Active Tasks', value: stats.active, icon: '🔥', color: 'var(--yellow)' },
            { label: 'Completed', value: stats.completed, icon: '✅', color: 'var(--green)' },
            { label: 'Total Tasks', value: stats.total, icon: '📋', color: 'var(--accent3)' },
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
