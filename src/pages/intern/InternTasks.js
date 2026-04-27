// src/pages/intern/InternTasks.js
import React, { useEffect, useState, useRef } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, query, where, serverTimestamp, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';

function ChatPanel({ task, onClose, internId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [chatDoc, setChatDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const { userData } = useAuth();
  const bottomRef = useRef(null);

  useEffect(() => {
    async function initChat() {
      const q = query(collection(db, 'task_chats'), where('taskId', '==', task.taskId || task.uid));
      const snap = await getDocs(q);
      let chatId;
      if (snap.empty) {
        const ref = await addDoc(collection(db, 'task_chats'), {
          taskId: task.taskId || task.uid,
          internshipId: task.internshipId,
          supervisorId: task.supervisorId || '',
          participantIds: [internId],
          lastMessage: '',
          lastMessageAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        chatId = ref.id;
      } else {
        chatId = snap.docs[0].id;
      }
      setChatDoc(chatId);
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
  }, [task, internId]);

  const sendMessage = async () => {
    if (!text.trim() || !chatDoc) return;
    const msg = text.trim();
    setText('');
    await addDoc(collection(db, 'task_chats', chatDoc, 'messages'), {
      text: msg,
      senderId: userData?.uid,
      senderRole: 'intern',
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
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 17 }}>{task.taskTitle || task.title}</div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>Task Chat</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕ Close</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}><div className="spinner" /></div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text2)', paddingTop: 60, fontSize: 14 }}>
              No messages yet. Say hello!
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
                    {!isMe && <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--yellow)', marginBottom: 4, textTransform: 'capitalize' }}>{m.senderRole}</div>}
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

export default function InternTasks() {
  const { userData } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatTask, setChatTask] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!userData?.uid) return;
    getDocs(query(collection(db, 'task_assignments'), where('internId', '==', userData.uid))).then(snap => {
      setTasks(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [userData]);

  const filtered = tasks.filter(t => filter === 'all' || t.status === filter);
  const active = tasks.filter(t => t.status === 'active').length;
  const completed = tasks.filter(t => t.status === 'completed').length;

  return (
    <Layout>
      <div className="fade-in">
        <div style={{ marginBottom: 28 }}>
          <div className="page-title">My Tasks</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 36, fontWeight: 800 }}>
              <span style={{ color: 'var(--yellow)' }}>{active}</span>
              <span style={{ color: 'var(--text2)', fontSize: 20 }}> active / </span>
              <span style={{ color: 'var(--green)' }}>{completed}</span>
              <span style={{ color: 'var(--text2)', fontSize: 20 }}> completed</span>
            </div>
          </div>
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {['all', 'active', 'completed'].map(f => (
            <button
              key={f}
              className={filter === f ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
              onClick={() => setFilter(f)}
              style={{ textTransform: 'capitalize' }}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No {filter !== 'all' ? filter : ''} tasks</div>
            <div className="empty-state-desc">Your supervisor will assign tasks to you</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(t => (
              <div key={t.uid} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{t.taskTitle || '—'}</div>
                    <span className={`badge ${t.status === 'active' ? 'badge-yellow' : 'badge-green'}`}>{t.status}</span>
                  </div>
                  {t.taskDescription && (
                    <div style={{ fontSize: 13, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.taskDescription}
                    </div>
                  )}
                  {t.internshipId && (
                    <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>📋 Internship task</div>
                  )}
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginLeft: 12, flexShrink: 0 }} onClick={() => setChatTask(t)}>
                  💬 Chat
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {chatTask && (
        <ChatPanel task={chatTask} onClose={() => setChatTask(null)} internId={userData?.uid} />
      )}
    </Layout>
  );
}
