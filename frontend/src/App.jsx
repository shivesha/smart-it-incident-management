import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { ProtectedRoute, RoleGuard, getRoleHomePath } from './components/ProtectedRoute';
import {
  AdminLayout,
  DashboardLayout,
  EmployeeLayout,
  EngineerLayout,
} from './layouts/DashboardLayout';
import { LoadingSpinner } from './components/LoadingSpinner';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EmployeeDashboard } from './dashboards/EmployeeDashboard';
import { EngineerDashboard } from './dashboards/EngineerDashboard';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { CreateIncidentPage } from './pages/CreateIncidentPage';
import { IncidentsListPage } from './pages/IncidentsListPage';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import { ManageUsersPage } from './pages/ManageUsersPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';

const RootRedirect = () => {
  const { isAuthenticated, loading, user } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Loading ResolveDesk..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

const PublicRoute = ({ children, expectedRole = null }) => {
  const { isAuthenticated, loading, user } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Loading ResolveDesk..." />;

  // If signed in and visiting /login (no specific portal) OR already signed into this portal, go home.
  // If signed into a DIFFERENT portal and visiting e.g. /admin/login, render the page so the user can switch portals cleanly.
  if (isAuthenticated && (!expectedRole || user.role === expectedRole)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }
  return children;
};

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <Routes>
              <Route path="/" element={<RootRedirect />} />

              {/* Unified Portal Selector + Separate Dedicated Portal Login Routes */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/admin/login"
                element={
                  <PublicRoute expectedRole="admin">
                    <LoginPage portalRole="admin" />
                  </PublicRoute>
                }
              />
              <Route
                path="/engineer/login"
                element={
                  <PublicRoute expectedRole="engineer">
                    <LoginPage portalRole="engineer" />
                  </PublicRoute>
                }
              />
              <Route
                path="/employee/login"
                element={
                  <PublicRoute expectedRole="employee">
                    <LoginPage portalRole="employee" />
                  </PublicRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <RegisterPage />
                  </PublicRoute>
                }
              />

              {/* Admin Portal (/admin/*) */}
              <Route
                path="/admin"
                element={
                  <RoleGuard allowedRoles={['admin']} redirectTo="/admin/login">
                    <AdminLayout />
                  </RoleGuard>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<ManageUsersPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
              </Route>

              {/* Engineer Portal (/engineer/*) */}
              <Route
                path="/engineer"
                element={
                  <RoleGuard allowedRoles={['engineer']} redirectTo="/engineer/login">
                    <EngineerLayout />
                  </RoleGuard>
                }
              >
                <Route index element={<Navigate to="/engineer/dashboard" replace />} />
                <Route path="dashboard" element={<EngineerDashboard />} />
              </Route>

              {/* Employee Portal (/employee/*) */}
              <Route
                path="/employee"
                element={
                  <RoleGuard allowedRoles={['employee']} redirectTo="/employee/login">
                    <EmployeeLayout />
                  </RoleGuard>
                }
              >
                <Route index element={<Navigate to="/employee/dashboard" replace />} />
                <Route path="dashboard" element={<EmployeeDashboard />} />
              </Route>

              {/* Shared Authenticated Routes (renders the signed-in user's role-specific layout) */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/incidents" element={<IncidentsListPage />} />
                <Route
                  path="/incidents/new"
                  element={
                    <RoleGuard allowedRoles={['employee', 'admin']}>
                      <CreateIncidentPage />
                    </RoleGuard>
                  }
                />
                <Route path="/incidents/:id" element={<IncidentDetailPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
