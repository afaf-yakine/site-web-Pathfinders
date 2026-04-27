// src/pages/supervisor/SupervisorAttendance.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, doc, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

const STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'];

function AttendanceModal({ interns, supervisorId, onClose, onSave }) {
  const [form, setForm] = useState({ internId: '', status: 'present', note: '', date: new Date().toISOString().split('T')[0] });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    const intern = interns.find(i => i.uid === form.internId);
    const data = {
      uid: '',
      internId: form.internId,
      internName: intern?.displayName || intern?.email || '',
      supervisorId,
      createdBySupervisorId: supervisorId,
      status: form.status,
      note: form.note,
      date: new Date(form.date),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'attendance_sessions'), data);
    onSave({ ...data, uid: ref.id });
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <div className="modal-title">Log Attendance</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="label">Intern</label>
            <select className="input" value={form.internId} onChange={e => setForm({ ...form, internId: e.target.value })}>
              <option value="">Select intern...</option>
              {interns.map(i => <option key={i.uid} value={i.uid}>{i.displayName || i.email}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Date</label>
            <input className="input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Note (optional)</label>
            <textarea className="input" rows={3} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Any notes..." style={{ resize: 'vertical' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading || !form.internId}>
            {loading ? <span className="spinner" /> : 'Log Attendance'}
          </button>
        </div>
      </div>
    </div>
  );
}

const statusBadge = { present: 'badge-green', absent: 'badge-red', late: 'badge-yellow', excused: 'badge-cyan' };

export default function SupervisorAttendance() {
  const { userData } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!userData?.uid) return;
    Promise.all([
      getDocs(query(collection(db, 'attendance_sessions'), where('supervisorId', '==', userData.uid))),
      getDocs(query(collection(db, 'internship_assignments'), where('supervisorId', '==', userData.uid))),
      getDocs(collection(db, 'users')),
    ]).then(([attSnap, assignSnap, usersSnap]) => {
      setSessions(attSnap.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => {
        const da = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const db2 = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return db2 - da;
      }));
      const internIds = new Set(assignSnap.docs.map(d => d.data().internId));
      const allUsers = usersSnap.docs.map(d => ({ uid: d.id, ...d.data() }));
      setInterns(allUsers.filter(u => internIds.has(u.uid)));
      setLoading(false);
    });
  }, [userData]);

  const formatDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">Attendance</div>
            <div className="page-subtitle">{sessions.length} session{sessions.length !== 1 ? 's' : ''} logged</div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Log Attendance</button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : sessions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📅</div>
              <div className="empty-state-title">No attendance sessions yet</div>
              <div className="empty-state-desc">Start logging attendance for your interns</div>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Intern</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.uid}>
                    <td style={{ fontWeight: 500 }}>{s.internName || '—'}</td>
                    <td style={{ color: 'var(--text2)' }}>{formatDate(s.date)}</td>
                    <td><span className={`badge ${statusBadge[s.status] || 'badge-purple'}`}>{s.status}</span></td>
                    <td style={{ color: 'var(--text2)', fontSize: 13 }}>{s.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showModal && (
        <AttendanceModal
          interns={interns}
          supervisorId={userData?.uid}
          onClose={() => setShowModal(false)}
          onSave={s => setSessions(prev => [s, ...prev])}
        />
      )}
    </Layout>
  );
}
