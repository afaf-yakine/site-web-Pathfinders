// src/pages/supervisor/SupervisorInternships.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

function InternshipModal({ item, supervisorId, onClose, onSave }) {
  const [form, setForm] = useState(item || { title: '', description: '' });
  const [loading, setLoading] = useState(false);
  const isEdit = !!item;

  const handleSave = async () => {
    setLoading(true);
    const data = { title: form.title, description: form.description, supervisorId, updatedAt: serverTimestamp() };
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
            <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Internship title" />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="input" rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the internship..." style={{ resize: 'vertical' }} />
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

export default function SupervisorInternships() {
  const { userData } = useAuth();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    if (!userData?.uid) return;
    getDocs(query(collection(db, 'internships'), where('supervisorId', '==', userData.uid))).then(snap => {
      setInternships(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [userData]);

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

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">My Internships</div>
            <div className="page-subtitle">{internships.length} internship{internships.length !== 1 ? 's' : ''}</div>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('add')}>+ New Internship</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}><div className="spinner" /></div>
        ) : internships.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🎓</div>
            <div className="empty-state-title">No internships yet</div>
            <div className="empty-state-desc">Create your first internship to get started</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {internships.map(i => (
              <div key={i.uid} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: 17, fontWeight: 700 }}>{i.title}</div>
                <div style={{ color: 'var(--text2)', fontSize: 14, flex: 1, lineHeight: 1.6 }}>{i.description || 'No description'}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setModal(i)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(i.uid)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {modal && (
        <InternshipModal
          item={modal === 'add' ? null : modal}
          supervisorId={userData?.uid}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </Layout>
  );
}
