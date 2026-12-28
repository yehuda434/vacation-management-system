import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AddVacationPage } from './pages/AddVacationPage';
import { AdminVacationsPage } from './pages/AdminVacationsPage';
import { AiRecommendationPage } from './pages/AiRecommendationPage';
import { EditVacationPage } from './pages/EditVacationPage';
import { LoginPage } from './pages/LoginPage';
import { McpAskPage } from './pages/McpAskPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportsPage } from './pages/ReportsPage';
import { VacationsPage } from './pages/VacationsPage';

const HomeRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <div className="spinner" />
        <span>Loading application...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin/vacations' : '/vacations'}
      replace
    />
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/about" element={<AboutPage />} />

              <Route
                path="/vacations"
                element={
                  <ProtectedRoute allowedRoles={['user']}>
                    <VacationsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/ai-recommendation"
                element={
                  <ProtectedRoute>
                    <AiRecommendationPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/mcp"
                element={
                  <ProtectedRoute>
                    <McpAskPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/vacations"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminVacationsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/vacations/new"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AddVacationPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/vacations/edit/:id"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <EditVacationPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <footer className="app-footer">
            <p>
              © {new Date().getFullYear()} HorizonVacations • Developed by{' '}
              <strong>Yehuda Chachamov</strong> • John Bryce Full Stack Project 03
            </p>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};
