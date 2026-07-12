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
import EvidenceBoard from "./pages/EvidenceBoard";
import Analytics from "./pages/Analytics";
import AuditTrail from "./pages/AuditTrail";
import SettingsPage from "./pages/Settings";
import AwaitingApproval from "./pages/AwaitingApproval";
import DownloadEvidence from "./pages/DownloadEvidence";
import Help from "./pages/Help";
import NotFound from "./pages/NotFound";
import Notifications from "./pages/Notifications";
import AccessApprovals from "./pages/AccessApprovals";
import EvidenceCustodyView from "./pages/evidence/EvidenceCustodyView";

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

const App = () => (
  <QueryClientProvider client={queryClient}>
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
          <Route
            path="/evidence"
            element={
              <ProtectedRoute>
                <EvidenceBoard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <Analytics />
              </ProtectedRoute>
            }
          />
            <Route path="/audit" element={<ProtectedRoute allowedRoles={['admin', 'auditor']}><AuditTrail /></ProtectedRoute>} />
            <Route path="/approvals" element={<ProtectedRoute><AccessApprovals /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute allowedRoles={['admin']}><SettingsPage /></ProtectedRoute>} />
            <Route path="/awaiting-approval" element={<ProtectedRoute><AwaitingApproval /></ProtectedRoute>} />
            <Route path="/download" element={<ProtectedRoute><DownloadEvidence /></ProtectedRoute>} />
            <Route path="/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/evidence/:id/custody" element={<ProtectedRoute><EvidenceCustodyView /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
