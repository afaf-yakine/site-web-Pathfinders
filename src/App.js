// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';

import Login from './pages/Login';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminInternships from './pages/admin/AdminInternships';
import AdminAssignments from './pages/admin/AdminAssignments';

import SupervisorDashboard from './pages/supervisor/SupervisorDashboard';
import SupervisorInternships from './pages/supervisor/SupervisorInternships';
import SupervisorTasks from './pages/supervisor/SupervisorTasks';
import SupervisorAttendance from './pages/supervisor/SupervisorAttendance';

import InternDashboard from './pages/intern/InternDashboard';
import InternTasks from './pages/intern/InternTasks';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, userData, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(userData?.role)) {
    const role = userData?.role;
    if (role === 'admin') return <Navigate to="/admin" replace />;
    if (role === 'supervisor') return <Navigate to="/supervisor" replace />;
    return <Navigate to="/intern" replace />;
  }
  return children;
}

function RootRedirect() {
  const { user, userData, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (userData?.role === 'admin') return <Navigate to="/admin" replace />;
  if (userData?.role === 'supervisor') return <Navigate to="/supervisor" replace />;
  return <Navigate to="/intern" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/internships" element={<ProtectedRoute allowedRoles={['admin']}><AdminInternships /></ProtectedRoute>} />
          <Route path="/admin/assignments" element={<ProtectedRoute allowedRoles={['admin']}><AdminAssignments /></ProtectedRoute>} />

          {/* Supervisor */}
          <Route path="/supervisor" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorDashboard /></ProtectedRoute>} />
          <Route path="/supervisor/internships" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorInternships /></ProtectedRoute>} />
          <Route path="/supervisor/tasks" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorTasks /></ProtectedRoute>} />
          <Route path="/supervisor/attendance" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorAttendance /></ProtectedRoute>} />

          {/* Intern */}
          <Route path="/intern" element={<ProtectedRoute allowedRoles={['intern']}><InternDashboard /></ProtectedRoute>} />
          <Route path="/intern/tasks" element={<ProtectedRoute allowedRoles={['intern']}><InternTasks /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
