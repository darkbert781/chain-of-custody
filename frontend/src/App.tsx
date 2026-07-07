import { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useThemeStore } from "@/stores/themeStore";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Evidence from "./pages/Evidence";
import SubmitEvidence from "./pages/SubmitEvidence";
import TransferCustody from "./pages/TransferCustody";
import Custody from "./pages/Custody";
import AuditTrail from "./pages/AuditTrail";
import SettingsPage from "./pages/Settings";
import AwaitingApproval from "./pages/AwaitingApproval";
import DownloadEvidence from "./pages/DownloadEvidence";
import Search from "./pages/Search";
import Help from "./pages/Help";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import Verification from "./pages/Verification";
import ScanQR from "./pages/ScanQR";
import CaseManagement from "./pages/CaseManagement";
import Notifications from "./pages/Notifications";
import EvidenceTimeline from "./pages/EvidenceTimeline";
import InvestigatorNotes from "./pages/InvestigatorNotes";
import RetentionPolicy from "./pages/RetentionPolicy";
import AnomalyDetection from "./pages/AnomalyDetection";
import CoCExplorer from "./pages/CoCExplorer";

const queryClient = new QueryClient();

// Protected Route wrapper
const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (user && !user.isActive && window.location.pathname !== '/awaiting-approval') {
    return <Navigate to="/awaiting-approval" replace />;
  }

  if (allowedRoles && user) {
    const userRole = user.role ? user.role.toLowerCase() : 'viewer';
    const isAllowed = allowedRoles.some(role => role.toLowerCase() === userRole);
    if (!isAllowed) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

// Theme initializer
const ThemeInitializer = ({ children }: { children: React.ReactNode }) => {
  const { isDark } = useThemeStore();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeInitializer>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            {/* Evidence and custody flows */}
            <Route path="/evidence" element={<ProtectedRoute><Evidence /></ProtectedRoute>} />
            <Route path="/custody" element={<ProtectedRoute><Custody /></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute allowedRoles={['admin', 'auditor']}><AuditTrail /></ProtectedRoute>} />
            <Route path="/submit" element={<ProtectedRoute allowedRoles={['admin', 'investigator']}><SubmitEvidence /></ProtectedRoute>} />
            <Route path="/transfer" element={<ProtectedRoute allowedRoles={['admin', 'investigator']}><TransferCustody /></ProtectedRoute>} />
            <Route path="/scan" element={<ProtectedRoute allowedRoles={['admin', 'investigator']}><ScanQR /></ProtectedRoute>} />
            <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute allowedRoles={['admin', 'auditor']}><Analytics /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={['admin', 'auditor', 'investigator']}><Reports /></ProtectedRoute>} />
            <Route path="/verify" element={<ProtectedRoute allowedRoles={['admin', 'auditor']}><Verification /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute allowedRoles={['admin']}><SettingsPage /></ProtectedRoute>} />
            <Route path="/awaiting-approval" element={<ProtectedRoute><AwaitingApproval /></ProtectedRoute>} />
            <Route path="/download" element={<ProtectedRoute><DownloadEvidence /></ProtectedRoute>} />
            <Route path="/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
            {/* New Feature Pages */}
            <Route path="/cases" element={<ProtectedRoute allowedRoles={['admin', 'investigator']}><CaseManagement /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/timeline" element={<ProtectedRoute><EvidenceTimeline /></ProtectedRoute>} />
            <Route path="/notes" element={<ProtectedRoute allowedRoles={['admin', 'investigator']}><InvestigatorNotes /></ProtectedRoute>} />
            <Route path="/retention" element={<ProtectedRoute allowedRoles={['admin']}><RetentionPolicy /></ProtectedRoute>} />
            <Route path="/anomaly" element={<ProtectedRoute allowedRoles={['admin', 'auditor']}><AnomalyDetection /></ProtectedRoute>} />
            <Route path="/explorer" element={<ProtectedRoute><CoCExplorer /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeInitializer>
  </QueryClientProvider>
);

export default App;
