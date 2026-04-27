// src/pages/admin/AdminUsers.js
import React, { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../../firebase/config';
import Layout from '../../components/Layout';

const ROLES = ['admin', 'supervisor', 'intern'];

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState(user || { displayName: '', email: '', role: 'intern', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEdit = !!user;

  const handleSave = async () => {
    setError(''); setLoading(true);
    try {
      if (isEdit) {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: form.displayName,
          role: form.role,
          updatedAt: serverTimestamp(),
        });
        onSave({ ...user, ...form });
      } else {
        const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          displayName: form.displayName,
          email: form.email,
          role: form.role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onSave({ uid: cred.user.uid, ...form });
      }
      onClose();
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <div className="modal-title">{isEdit ? 'Edit User' : 'Add User'}</div>
        {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--red)', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="label">Full Name</label>
            <input className="input" value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} placeholder="John Doe" />
          </div>
          {!isEdit && (
            <>
              <div className="form-group">
                <label className="label">Email</label>
                <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
              </div>
              <div className="form-group">
                <label className="label">Password</label>
                <input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
              </div>
            </>
          )}
          <div className="form-group">
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? <span className="spinner" /> : (isEdit ? 'Save Changes' : 'Create User')}
          </button>
        </div>
      </div>
    </div>
  );
}

const roleColors = { admin: 'badge-red', supervisor: 'badge-yellow', intern: 'badge-green' };

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | userObj
  const [search, setSearch] = useState('');

  useEffect(() => {
    getDocs(collection(db, 'users')).then(snap => {
      setUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  const handleDelete = async (uid) => {
    if (!window.confirm('Delete this user?')) return;
    await deleteDoc(doc(db, 'users', uid));
    setUsers(u => u.filter(x => x.uid !== uid));
  };

  const handleSave = (updated) => {
    setUsers(prev => {
      const idx = prev.findIndex(u => u.uid === updated.uid);
      if (idx >= 0) { const n = [...prev]; n[idx] = { ...prev[idx], ...updated }; return n; }
      return [...prev, updated];
    });
  };

  const filtered = users.filter(u =>
    u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.role?.includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">Users</div>
            <div className="page-subtitle">{users.length} total users</div>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('add')}>+ Add User</button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <input className="input" style={{ maxWidth: 320 }} placeholder="Search by name, email or role..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">👥</div><div className="empty-state-title">No users found</div></div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.uid}>
                    <td style={{ fontWeight: 500 }}>{u.displayName || '—'}</td>
                    <td style={{ color: 'var(--text2)' }}>{u.email}</td>
                    <td><span className={`badge ${roleColors[u.role] || 'badge-purple'}`}>{u.role}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-ghost btn-sm" style={{ marginRight: 8 }} onClick={() => setModal(u)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.uid)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal && (
        <UserModal
          user={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </Layout>
  );
}
