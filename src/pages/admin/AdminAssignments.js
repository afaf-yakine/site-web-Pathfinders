// src/pages/admin/AdminAssignments.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Layout from '../../components/Layout';
import { useAuth } from '../../contexts/AuthContext';

function AssignModal({ interns, internships, onClose, onSave }) {
  const [internId, setInternId] = useState('');
  const [internshipId, setInternshipId] = useState('');
  const [loading, setLoading] = useState(false);
  const { userData } = useAuth();

  const handleSave = async () => {
    if (!internId || !internshipId) return;
    setLoading(true);
    const intern = interns.find(i => i.uid === internId);
    const internship = internships.find(i => i.uid === internshipId);
    const data = {
      internId,
      internName: intern?.displayName || intern?.email || '',
      internshipId,
      internshipTitle: internship?.title || '',
      supervisorId: internship?.supervisorId || '',
      assignedByAdminId: userData?.uid || '',
      status: 'active',
      assignedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'internship_assignments'), data);
    onSave({ uid: ref.id, ...data });
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <div className="modal-title">Assign Internship to Intern</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="label">Select Intern</label>
            <select className="input" value={internId} onChange={e => setInternId(e.target.value)}>
              <option value="">Choose intern...</option>
              {interns.map(i => <option key={i.uid} value={i.uid}>{i.displayName || i.email}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Select Internship</label>
            <select className="input" value={internshipId} onChange={e => setInternshipId(e.target.value)}>
              <option value="">Choose internship...</option>
              {internships.map(i => <option key={i.uid} value={i.uid}>{i.title}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading || !internId || !internshipId}>
            {loading ? <span className="spinner" /> : 'Assign'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [interns, setInterns] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    Promise.all([
      getDocs(collection(db, 'internship_assignments')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'internships')),
    ]).then(([aSnap, uSnap, iSnap]) => {
      setAssignments(aSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
      const users = uSnap.docs.map(d => ({ uid: d.id, ...d.data() }));
      setInterns(users.filter(u => u.role === 'intern'));
      setInternships(iSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  const handleDelete = async (uid) => {
    if (!window.confirm('Remove this assignment?')) return;
    await deleteDoc(doc(db, 'internship_assignments', uid));
    setAssignments(a => a.filter(x => x.uid !== uid));
  };

  const statusBadge = (s) => {
    if (s === 'active') return 'badge-green';
    if (s === 'completed') return 'badge-cyan';
    return 'badge-yellow';
  };

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">Assignments</div>
            <div className="page-subtitle">Manage intern-to-internship assignments</div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Assign Intern</button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : assignments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <div className="empty-state-title">No assignments yet</div>
              <div className="empty-state-desc">Assign interns to internships to get started</div>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Intern</th>
                  <th>Internship</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a.uid}>
                    <td style={{ fontWeight: 500 }}>{a.internName || '—'}</td>
                    <td style={{ color: 'var(--text2)' }}>{a.internshipTitle || '—'}</td>
                    <td><span className={`badge ${statusBadge(a.status)}`}>{a.status}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.uid)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showModal && (
        <AssignModal
          interns={interns}
          internships={internships}
          onClose={() => setShowModal(false)}
          onSave={a => setAssignments(prev => [a, ...prev])}
        />
      )}
    </Layout>
  );
}
