import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, dashboardPathForRole, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import type { ApiUser } from './lib/api';

const EmergencyPage = lazy(() =>
  import('./pages/EmergencyPage').then((m) => ({ default: m.EmergencyPage })),
);
const TrackPage = lazy(() => import('./pages/TrackPage').then((m) => ({ default: m.TrackPage })));
const TriagePage = lazy(() => import('./pages/TriagePage').then((m) => ({ default: m.TriagePage })));
const AppointmentsPage = lazy(() =>
  import('./pages/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })),
);
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const AdoptionPage = lazy(() =>
  import('./pages/AdoptionPage').then((m) => ({ default: m.AdoptionPage })),
);
const DonatePage = lazy(() => import('./pages/DonatePage').then((m) => ({ default: m.DonatePage })));
const ThankYouPage = lazy(() =>
  import('./pages/ThankYouPage').then((m) => ({ default: m.ThankYouPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

const CustomerDashboard = lazy(() =>
  import('./pages/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard })),
);
const DoctorDashboard = lazy(() =>
  import('./pages/DoctorDashboard').then((m) => ({ default: m.DoctorDashboard })),
);
const RescueDashboard = lazy(() =>
  import('./pages/RescueDashboard').then((m) => ({ default: m.RescueDashboard })),
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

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
    <ErrorBoundary>
      <PreferencesProvider>
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <Layout>
                <Suspense fallback={<PageSkeleton />}>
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
                    <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />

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
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </Layout>
            </CartProvider>
          </AuthProvider>
        </BrowserRouter>
      </PreferencesProvider>
    </ErrorBoundary>
  );
}

export default App;
