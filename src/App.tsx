import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, dashboardPathForRole, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { PWAProvider } from './context/PWAContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { TrackPage } from './pages/TrackPage';
import { ShopPage } from './pages/ShopPage';
import { AdoptionPage } from './pages/AdoptionPage';
import { DonatePage } from './pages/DonatePage';
import { TriagePage } from './pages/TriagePage';
import { ThankYouPage } from './pages/ThankYouPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { DoctorDashboard } from './pages/DoctorDashboard';
import { RescueDashboard } from './pages/RescueDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import type { ApiUser } from './lib/api';

function ProtectedRoute({
  roles,
  children,
}: {
  roles: ApiUser['role'][];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Restoring session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <PreferencesProvider>
      <PWAProvider>
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/login" element={<Navigate to="/auth" replace />} />
              <Route path="/emergency" element={<EmergencyPage />} />
              <Route path="/track" element={<TrackPage />} />
              <Route path="/triage" element={<TriagePage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/adoption" element={<AdoptionPage />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/thank-you" element={<ThankYouPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor"
                element={
                  <ProtectedRoute roles={['DOCTOR', 'ADMIN']}>
                    <DoctorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rescue"
                element={
                  <ProtectedRoute roles={['RESCUE', 'ADMIN']}>
                    <RescueDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['ADMIN', 'EMPLOYEE']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
      </PWAProvider>
    </PreferencesProvider>
  );
}

export default App;
