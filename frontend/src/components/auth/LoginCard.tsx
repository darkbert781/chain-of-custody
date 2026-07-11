import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Fingerprint,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { useAuthStore } from '@/stores/authStore';
import { getPrincipal } from '@/lib/internetIdentity';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

type AuthStatus = 'idle' | 'checking' | 'registering' | 'awaiting_approval' | 'authenticated' | 'error';

export const LoginCard = () => {
  const { login, setLoading } = useAuthStore();
  const { 
    authStatus, 
    setAuthStatus, 
    isLoading, 
    handleInternetIdentityLogin, 
    logAuditEvent 
  } = useAuth();
  
  const navigate = useNavigate();
  const [regData, setRegData] = useState({ name: '', department: '' });

  const handleRegister = async () => {
    if (!regData.name || !regData.department) {
      toast.error('Name and Department are required');
      return;
    }

    setLoading(true);
    try {
      const evidenceActor = await getEvidenceActor();
      const principal = await getPrincipal();
      if (!principal) throw new Error('No principal found');

      const userData = await evidenceActor.registerUser(regData.name, regData.department) as any;

      const userObj = {
        principal,
        name: userData.name,
        department: userData.department,
        role: Object.keys(userData.role)[0].toLowerCase(),
        isActive: userData.isActive,
      };

      login(userObj);

      if (userData.isActive) {
        setAuthStatus('authenticated');
        toast.success('Registration successful. Redirecting to dashboard...');
        setTimeout(() => navigate('/dashboard'), 1000);
      } else {
        setAuthStatus('awaiting_approval');
        toast.info('Registration submitted. Awaiting Administrator approval.');
        setTimeout(() => navigate('/awaiting-approval'), 1000);
      }

      await logAuditEvent('user_registered', principal, `Registered: ${regData.name} in ${regData.department}`);
    } catch (error) {
      console.error('Registration error:', error);
      toast.error('Failed to register profile');
    } finally {
      setLoading(false);
    }
  };


  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-sm mx-auto"
    >
      <div className="relative rounded-3xl border border-neutral-200 bg-white shadow-xl overflow-hidden p-8 flex flex-col items-center gap-0">

        {/* Header Section */}
        <div className="text-center mb-6 relative z-10">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-ink mb-2">
            {authStatus === 'registering' ? 'Complete Profile' : ''}
          </h2>
          <p className="text-sm text-ink/60 max-w-[280px] mx-auto leading-relaxed">
            {authStatus === 'registering'
              ? 'Tell us who you are to begin your secure session.'
              : ''}
          </p>
        </div>

        {/* Dynamic Content Area */}
        <div className="w-full relative z-10 space-y-6">
          <AnimatePresence mode="wait">
            {authStatus === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Button
                  onClick={handleInternetIdentityLogin}
                  disabled={isLoading}
                  className="w-full h-12 relative overflow-hidden group/btn font-semibold text-sm rounded-xl bg-electric text-white hover:bg-electric/90 shadow-md border-0 transition-all hover:-translate-y-0.5"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Fingerprint className="w-4 h-4" />
                    )}
                    Continue with Internet Identity
                  </span>
                </Button>
              </motion.div>
            )}

            {authStatus === 'checking' && (
              <motion.div
                key="checking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-3 py-6"
              >
                <Loader2 className="w-8 h-8 text-electric animate-spin" />
                <p className="text-xs font-bold text-electric uppercase tracking-widest animate-pulse">
                  Verifying Identity...
                </p>
              </motion.div>
            )}

            {authStatus === 'registering' && (
              <motion.div
                key="registering"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-ink/60 ml-1">Full Name</label>
                  <input
                    type="text"
                    value={regData.name}
                    onChange={(e) => setRegData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full h-11 bg-neutral-50 border border-neutral-200 rounded-lg px-4 text-ink text-sm outline-none focus:border-electric focus:ring-1 focus:ring-electric/30 transition-all"
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-ink/60 ml-1">Department</label>
                  <input
                    type="text"
                    value={regData.department}
                    onChange={(e) => setRegData(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full h-11 bg-neutral-50 border border-neutral-200 rounded-lg px-4 text-ink text-sm outline-none focus:border-electric focus:ring-1 focus:ring-electric/30 transition-all"
                    placeholder="e.g. Cyber Crimes Unit"
                  />
                </div>
                <Button
                  onClick={handleRegister}
                  disabled={isLoading}
                  className="w-full h-11 bg-electric text-white font-semibold rounded-lg mt-2 hover:bg-electric/90 shadow-sm transition-all"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Official Profile'}
                </Button>
              </motion.div>
            )}

            {(authStatus === 'authenticated' || authStatus === 'awaiting_approval') && (
              <motion.div
                key="final"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center text-center py-6"
              >
                <div className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center mb-4 border-2 shadow-lg",
                  authStatus === 'authenticated'
                    ? "bg-success/10 border-success/30 text-success"
                    : "bg-amber-500/10 border-amber-500/30 text-amber-500"
                )}>
                  {authStatus === 'authenticated' ? <CheckCircle2 className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {authStatus === 'authenticated' ? 'Identity Verified' : 'Awaiting Approval'}
                </h3>
                <p className="text-sm text-neutral-400 max-w-[250px]">
                  {authStatus === 'authenticated'
                    ? 'Secure connection established. Accessing forensic dashboard...'
                    : 'System Administrator must verify your profile before granting access.'}
                </p>
                {authStatus === 'authenticated' && (
                  <Loader2 className="w-5 h-5 text-success animate-spin mt-6 opacity-50" />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Technical Footer */}
        <div className="mt-12 text-center relative z-10">
        </div>
      </div>
    </motion.div>
  );
};

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}
