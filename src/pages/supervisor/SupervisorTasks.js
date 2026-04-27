// src/pages/supervisor/SupervisorTasks.js
import React, { useEffect, useState, useRef } from 'react';
import {
  collection, getDocs, addDoc, updateDoc, doc, query, where,
  serverTimestamp, orderBy, onSnapshot, getDoc
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

const STATUS_OPTIONS = ['active', 'completed'];

function TaskModal({ item, internships, supervisorId, onClose, onSave }) {
  const [form, setForm] = useState(item || { title: '', description: '', internshipId: '', status: 'active', dueDate: '' });
  const [loading, setLoading] = useState(false);
  const isEdit = !!item;

  const handleSave = async () => {
    setLoading(true);
    const internship = internships.find(i => i.uid === form.internshipId);
    const data = {
      title: form.title,
      description: form.description,
      internshipId: form.internshipId,
      internshipTitle: internship?.title || '',
      status: form.status,
      supervisorId,
      updatedAt: serverTimestamp(),
      dueDate: form.dueDate ? new Date(form.dueDate) : null,
    };
    if (isEdit) {
      await updateDoc(doc(db, 'tasks', item.uid), data);
      onSave({ ...item, ...data });
    } else {
      const ref = await addDoc(collection(db, 'tasks'), { ...data, createdByAdminId: supervisorId, createdAt: serverTimestamp() });
      onSave({ uid: ref.id, ...data });
    }
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-in">
        <div className="modal-title">{isEdit ? 'Edit Task' : 'New Task'}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="label">Task Title</label>
            <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Build REST API" />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Task details..." style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="label">Internship</label>
            <select className="input" value={form.internshipId} onChange={e => setForm({ ...form, internshipId: e.target.value })}>
              <option value="">Select internship...</option>
              {internships.map(i => <option key={i.uid} value={i.uid}>{i.title}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Due Date</label>
            <input className="input" type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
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

function ChatPanel({ task, onClose, supervisorId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [chatDoc, setChatDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const { userData } = useAuth();
  const bottomRef = useRef(null);

  useEffect(() => {
    // Find or create task_chat
    async function initChat() {
      const q = query(collection(db, 'task_chats'), where('taskId', '==', task.uid));
      const snap = await getDocs(q);
      let chatId;
      if (snap.empty) {
        const ref = await addDoc(collection(db, 'task_chats'), {
          taskId: task.uid,
          internshipId: task.internshipId,
          supervisorId,
          participantIds: [supervisorId],
          lastMessage: '',
          lastMessageAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        chatId = ref.id;
        setChatDoc(ref.id);
      } else {
        chatId = snap.docs[0].id;
        setChatDoc(chatId);
      }
      // Subscribe to messages
      const msgQuery = query(collection(db, 'task_chats', chatId, 'messages'), orderBy('createdAt', 'asc'));
      const unsub = onSnapshot(msgQuery, (s) => {
        setMessages(s.docs.map(d => ({ uid: d.id, ...d.data() })));
        setLoading(false);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      });
      return unsub;
    }
    const cleanup = initChat();
    return () => { cleanup.then(fn => fn && fn()); };
  }, [task.uid, supervisorId, task.internshipId]);

  const sendMessage = async () => {
    if (!text.trim() || !chatDoc) return;
    const msg = text.trim();
    setText('');
    await addDoc(collection(db, 'task_chats', chatDoc, 'messages'), {
      text: msg,
      senderId: userData?.uid,
      senderRole: 'supervisor',
      readBy: [userData?.uid],
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'task_chats', chatDoc), {
      lastMessage: msg,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  const formatTime = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex',
      alignItems: 'center', justifyContent: 'flex-end', zIndex: 1000, backdropFilter: 'blur(4px)',
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="fade-in" style={{
        width: '100%', maxWidth: 420, height: '100vh',
        background: 'var(--card)', borderLeft: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 17 }}>{task.title}</div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>Task Chat</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕ Close</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}><div className="spinner" /></div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text2)', paddingTop: 60, fontSize: 14 }}>
              No messages yet. Start the conversation!
            </div>
          ) : (
            messages.map(m => {
              const isMe = m.senderId === userData?.uid;
              return (
                <div key={m.uid} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    maxWidth: '80%', padding: '10px 14px', borderRadius: 12,
                    background: isMe ? 'var(--accent)' : 'var(--bg3)',
                    color: isMe ? '#fff' : 'var(--text)',
                    fontSize: 14, lineHeight: 1.5,
                    borderBottomRightRadius: isMe ? 2 : 12,
                    borderBottomLeftRadius: isMe ? 12 : 2,
                  }}>
                    {!isMe && <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent3)', marginBottom: 4, textTransform: 'capitalize' }}>{m.senderRole}</div>}
                    {m.text}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 3 }}>{formatTime(m.createdAt)}</div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{ padding: 16, borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
          <input
            className="input"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Type a message..."
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={sendMessage} disabled={!text.trim()}>Send</button>
        </div>
      </div>
    </div>
  );
}

export default function SupervisorTasks() {
  const { userData } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [chatTask, setChatTask] = useState(null);

  useEffect(() => {
    if (!userData?.uid) return;
    Promise.all([
      getDocs(query(collection(db, 'tasks'), where('supervisorId', '==', userData.uid))),
      getDocs(query(collection(db, 'internships'), where('supervisorId', '==', userData.uid))),
    ]).then(([tSnap, iSnap]) => {
      setTasks(tSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setInternships(iSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [userData]);

  const handleSave = (saved) => {
    setTasks(prev => {
      const idx = prev.findIndex(t => t.uid === saved.uid);
      if (idx >= 0) { const n = [...prev]; n[idx] = saved; return n; }
      return [...prev, saved];
    });
  };

  const toggleStatus = async (task) => {
    const newStatus = task.status === 'active' ? 'completed' : 'active';
    await updateDoc(doc(db, 'tasks', task.uid), { status: newStatus, updatedAt: serverTimestamp() });
    setTasks(prev => prev.map(t => t.uid === task.uid ? { ...t, status: newStatus } : t));
  };

  const statusBadge = (s) => s === 'active' ? 'badge-green' : 'badge-cyan';

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <div className="page-title">Tasks</div>
            <div className="page-subtitle">{tasks.length} task{tasks.length !== 1 ? 's' : ''} · {tasks.filter(t => t.status === 'active').length} active</div>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('add')}>+ New Task</button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <div className="empty-state-title">No tasks yet</div>
              <div className="empty-state-desc">Create tasks for your interns</div>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Internship</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(t => (
                  <tr key={t.uid}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{t.title}</div>
                      {t.description && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description}</div>}
                    </td>
                    <td style={{ color: 'var(--text2)' }}>{t.internshipTitle || '—'}</td>
                    <td>
                      <button
                        className={`badge ${statusBadge(t.status)}`}
                        style={{ cursor: 'pointer', border: 'none', background: t.status === 'active' ? 'rgba(34,197,94,0.15)' : 'rgba(6,182,212,0.15)' }}
                        onClick={() => toggleStatus(t)}
                        title="Click to toggle status"
                      >
                        {t.status}
                      </button>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-ghost btn-sm" style={{ marginRight: 8 }} onClick={() => setChatTask(t)}>💬 Chat</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setModal(t)}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {modal && (
        <TaskModal
          item={modal === 'add' ? null : modal}
          internships={internships}
          supervisorId={userData?.uid}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {chatTask && (
        <ChatPanel task={chatTask} onClose={() => setChatTask(null)} supervisorId={userData?.uid} />
      )}
    </Layout>
  );
}
