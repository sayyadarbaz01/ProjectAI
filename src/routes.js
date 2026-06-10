import { lazy } from 'react';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const OTPVerificationPage = lazy(() => import('@/pages/auth/OTPVerificationPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const ClientsPage = lazy(() => import('@/pages/crm/ClientsPage'));
const LeadClientsPage = lazy(() => import('@/pages/crm/LeadClientsPage'));
const TaxAutomationPage = lazy(() => import('@/pages/automation/TaxAutomationPage'));
const ITRPage = lazy(() => import('@/pages/itr/ITRPage'));
const GSTPage = lazy(() => import('@/pages/gst/GSTPage'));
const StatusTrackerPage = lazy(() => import('@/pages/tracking/StatusTrackerPage'));
const DocumentsPage = lazy(() => import('@/pages/documents/DocumentsPage'));
const PaymentPage = lazy(() => import('@/pages/payment/PaymentPage'));
const CommunicationPage = lazy(() => import('@/pages/communication/CommunicationPage'));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));
const SaaSMVPPage = lazy(() => import('@/pages/saas/SaaSMVPPage'));

export const publicRoutes = [{ path: '/', element: <LandingPage /> }];

export const authRoutes = [
  { path: '/login', element: <LoginPage /> },
  { path: '/signup', element: <SignupPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/otp-verify', element: <OTPVerificationPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
];

export const appRoutes = [
  { path: 'dashboard', element: <DashboardPage /> },
  { path: 'clients', element: <ClientsPage /> },
  { path: 'clients/:id', element: <ClientsPage /> },
  { path: 'lead-clients', element: <LeadClientsPage /> },
  { path: 'lead-clients/:id', element: <LeadClientsPage /> },

  // Main automation center + backward-compatible aliases used by dashboard cards/buttons.
  { path: 'tax-automation', element: <TaxAutomationPage /> },
  { path: 'automation', element: <TaxAutomationPage /> },
  { path: 'compliance-calendar', element: <TaxAutomationPage /> },

  // Filing workspaces used by dashboard quick links.
  { path: 'itr', element: <ITRPage /> },
  { path: 'itr/:id', element: <ITRPage /> },
  { path: 'gst', element: <GSTPage /> },
  { path: 'gst/:id', element: <GSTPage /> },
  { path: 'status-tracker', element: <StatusTrackerPage /> },
  { path: 'tracking', element: <StatusTrackerPage /> },

  { path: 'documents', element: <DocumentsPage /> },
  { path: 'payments', element: <PaymentPage /> },
  { path: 'communication', element: <CommunicationPage /> },
  { path: 'reports', element: <ReportsPage /> },
  { path: 'saas-mvp', element: <SaaSMVPPage />, allowedRoles: ['SuperAdmin', 'Admin'] },
  { path: 'admin', element: <AdminPage />, allowedRoles: ['SuperAdmin', 'Admin', 'Manager'] },
];
