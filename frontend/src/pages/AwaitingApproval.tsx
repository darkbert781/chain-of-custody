import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AwaitingApproval = () => {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl space-y-8 py-12">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">Account Pending Verification</h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Your profile has been successfully registered on the blockchain and is currently awaiting administrator review.
          </p>
          <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200/80 text-sm">
            Once an administrator approves your account and assigns your official role (Investigator, Auditor, etc.),
            you will automatically gain access to the secure forensic dashboard.
          </div>
        </div>

        <div className="pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={handleLogout}
            className="rounded-xl h-12 px-6 gap-2 border-white/10 hover:bg-white/5"
          >
            <LogOut className="w-4 h-4" />
            Sign Out of System
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AwaitingApproval;
