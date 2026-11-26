import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'sonner';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { ClinicLayout } from './layouts/ClinicLayout';
import { PlatformLayout } from './layouts/PlatformLayout';

// Public Pages
import { Home } from './pages/public/Home';
import { Features } from './pages/public/Features';
import { HowItWorks } from './pages/public/HowItWorks';
import { ForClinics } from './pages/public/ForClinics';
import { About } from './pages/public/About';
import { Contact } from './pages/public/Contact';
import { Register } from './pages/public/Register';
import { Login } from './pages/public/Login';
import { PlatformLogin } from './pages/public/PlatformLogin';

// Clinic Pages
import { Dashboard } from './pages/clinic/Dashboard';
import { OnboardingWizard } from './pages/clinic/OnboardingWizard';
import { Appointments } from './pages/clinic/Appointments';
import { Doctors } from './pages/clinic/Doctors';
import { Services } from './pages/clinic/Services';
import { Schedules } from './pages/clinic/Schedules';
import { Patients } from './pages/clinic/Patients';
import { Integrations } from './pages/clinic/Integrations';
import { WidgetSettings } from './pages/clinic/WidgetSettings';
import { Settings } from './pages/clinic/Settings';

// Platform Pages
import { PlatformDashboard } from './pages/platform/Dashboard';
import { ClinicsList } from './pages/platform/ClinicsList';

const ProtectedClinicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="p-8 text-center text-sm text-slate-500">Authenticating...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const ProtectedPlatformRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('medislot_platform_token');
  if (!token) return <Navigate to="/platform/login" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          {/* Public Marketing Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/features" element={<Features />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/for-clinics" element={<ForClinics />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
          </Route>

          {/* Platform Auth */}
          <Route path="/platform/login" element={<PlatformLogin />} />

          {/* Protected Clinic Portal Routes */}
          <Route
            path="/clinic"
            element={
              <ProtectedClinicRoute>
                <ClinicLayout />
              </ProtectedClinicRoute>
            }
          >
            <Route index element={<Navigate to="/clinic/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="onboarding" element={<OnboardingWizard />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="doctors" element={<Doctors />} />
            <Route path="services" element={<Services />} />
            <Route path="schedules" element={<Schedules />} />
            <Route path="patients" element={<Patients />} />
            <Route path="integrations" element={<Integrations />} />
            <Route path="widget" element={<WidgetSettings />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Protected Platform Admin Portal Routes */}
          <Route
            path="/platform"
            element={
              <ProtectedPlatformRoute>
                <PlatformLayout />
              </ProtectedPlatformRoute>
            }
          >
            <Route index element={<Navigate to="/platform/dashboard" replace />} />
            <Route path="dashboard" element={<PlatformDashboard />} />
            <Route path="clinics" element={<ClinicsList />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};
