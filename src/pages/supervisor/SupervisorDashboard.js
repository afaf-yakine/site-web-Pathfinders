// src/pages/supervisor/SupervisorDashboard.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

export default function SupervisorDashboard() {
  const { userData } = useAuth();
  const [stats, setStats] = useState({ interns: 0, internships: 0, tasks: 0, activeTasks: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData?.uid) return;
    async function load() {
      const [assignSnap, internSnap, taskSnap] = await Promise.all([
        getDocs(query(collection(db, 'internship_assignments'), where('supervisorId', '==', userData.uid))),
        getDocs(query(collection(db, 'internships'), where('supervisorId', '==', userData.uid))),
        getDocs(query(collection(db, 'tasks'), where('supervisorId', '==', userData.uid))),
      ]);
      const internIds = new Set(assignSnap.docs.map(d => d.data().internId));
      const tasks = taskSnap.docs.map(d => d.data());
      setStats({
        interns: internIds.size,
        internships: internSnap.size,
        tasks: tasks.length,
        activeTasks: tasks.filter(t => t.status === 'active').length,
      });
      setLoading(false);
    }
    load();
  }, [userData]);

  if (loading) return <Layout><div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} /></div></Layout>;

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 32 }}>
          <div className="page-title">Welcome back, {userData?.displayName?.split(' ')[0] || 'Supervisor'} 👋</div>
          <div className="page-subtitle">Here's your overview for today</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {[
            { label: 'My Interns', value: stats.interns, icon: '👥', color: 'var(--green)' },
            { label: 'My Internships', value: stats.internships, icon: '🎓', color: 'var(--cyan)' },
            { label: 'Total Tasks', value: stats.tasks, icon: '✅', color: 'var(--accent3)' },
            { label: 'Active Tasks', value: stats.activeTasks, icon: '🔥', color: 'var(--yellow)' },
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
