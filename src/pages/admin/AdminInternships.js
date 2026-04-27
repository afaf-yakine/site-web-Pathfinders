// src/pages/admin/AdminInternships.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import Layout from '../../components/Layout';

function InternshipModal({ item, supervisors, onClose, onSave }) {
  const [form, setForm] = useState(item || { title: '', description: '', supervisorId: '' });
  const [loading, setLoading] = useState(false);
  const isEdit = !!item;

  const handleSave = async () => {
    setLoading(true);
    const data = { title: form.title, description: form.description, supervisorId: form.supervisorId, updatedAt: serverTimestamp() };
    if (isEdit) {
      await updateDoc(doc(db, 'internships', item.uid), data);
      onSave({ ...item, ...data });
    } else {
      const ref = await addDoc(collection(db, 'internships'), { ...data, createdAt: serverTimestamp() });
      onSave({ uid: ref.id, ...data });
    }
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <div className="modal-title">{isEdit ? 'Edit Internship' : 'New Internship'}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="label">Title</label>
            <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Software Engineering Internship" />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="input" rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the internship..." style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="label">Supervisor</label>
            <select className="input" value={form.supervisorId} onChange={e => setForm({ ...form, supervisorId: e.target.value })}>
              <option value="">Select supervisor...</option>
              {supervisors.map(s => <option key={s.uid} value={s.uid}>{s.displayName || s.email}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading || !form.title}>
            {loading ? <span className="spinner" /> : (isEdit ? 'Save' : 'Create')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminInternships() {
  const [internships, setInternships] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    Promise.all([
      getDocs(collection(db, 'internships')),
      getDocs(collection(db, 'users')),
    ]).then(([iSnap, uSnap]) => {
      setInternships(iSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setSupervisors(uSnap.docs.map(d => ({ uid: d.id, ...d.data() })).filter(u => u.role === 'supervisor'));
      setLoading(false);
    });
  }, []);

  const handleDelete = async (uid) => {
    if (!window.confirm('Delete this internship?')) return;
    await deleteDoc(doc(db, 'internships', uid));
    setInternships(i => i.filter(x => x.uid !== uid));
  };

  const handleSave = (saved) => {
    setInternships(prev => {
      const idx = prev.findIndex(i => i.uid === saved.uid);
      if (idx >= 0) { const n = [...prev]; n[idx] = saved; return n; }
      return [...prev, saved];
    });
  };

  const getSupervisorName = (id) => supervisors.find(s => s.uid === id)?.displayName || supervisors.find(s => s.uid === id)?.email || '—';

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">Internships</div>
            <div className="page-subtitle">{internships.length} internships total</div>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('add')}>+ New Internship</button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : internships.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🎓</div><div className="empty-state-title">No internships yet</div><div className="empty-state-desc">Create your first internship</div></div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Description</th>
                  <th>Supervisor</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {internships.map(i => (
                  <tr key={i.uid}>
                    <td style={{ fontWeight: 500 }}>{i.title}</td>
                    <td style={{ color: 'var(--text2)', maxWidth: 240 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {i.description || '—'}
                      </div>
                    </td>
                    <td><span className="badge badge-yellow">{getSupervisorName(i.supervisorId)}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-ghost btn-sm" style={{ marginRight: 8 }} onClick={() => setModal(i)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(i.uid)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {modal && (
        <InternshipModal
          item={modal === 'add' ? null : modal}
          supervisors={supervisors}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </Layout>
  );
}
