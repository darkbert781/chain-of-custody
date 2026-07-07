import { useState, useCallback } from 'react';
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
        toast.success('Registration successful. You are the System Admin.');
      } else {
        setAuthStatus('awaiting_approval');
        toast.info('Registration submitted. Awaiting Administrator approval.');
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
      className="w-full max-w-md mx-auto"
    >
      <div className="relative rounded-[2.5rem] border border-white/5 bg-neutral-900/40 dark:bg-card/40 backdrop-blur-[40px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] overflow-hidden p-10 sm:p-14 flex flex-col items-center gap-0 group">

        {/* Animated Accent Glows */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-32 -mt-16 group-hover:bg-primary/20 transition-all duration-700 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-violet-500/5 rounded-full blur-[80px] -ml-32 -mb-16 pointer-events-none" />

        {/* Floating Icon */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative mb-8 w-20 h-20 rounded-[2rem] bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border border-primary/20 flex items-center justify-center shadow-inner"
        >
          <ShieldCheck className="w-10 h-10 text-primary" />
          <div className="absolute inset-0 rounded-[2rem] bg-primary/5 blur-xl group-hover:bg-primary/10 transition-colors" />
        </motion.div>

        {/* Header Section */}
        <div className="text-center mb-8 relative z-10">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
            {authStatus === 'registering' ? 'Complete Profile' : ''}
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 max-w-[300px] mx-auto leading-relaxed font-medium">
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
                  className="w-full h-14 relative overflow-hidden group/btn font-bold text-sm rounded-2xl bg-white text-black hover:bg-neutral-100 shadow-[0_10px_30px_-10px_rgba(255,255,255,0.2)] border-0 transition-all hover:-translate-y-1 active:translate-y-0"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin opacity-80" />
                    ) : (
                      <Fingerprint className="w-5 h-5 opacity-80" />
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
                className="flex flex-col items-center gap-4 py-8"
              >
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <p className="text-sm font-bold text-primary uppercase tracking-widest animate-pulse">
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
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 ml-1">Full Name</label>
                  <input
                    type="text"
                    value={regData.name}
                    onChange={(e) => setRegData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-white text-sm outline-none focus:border-primary/50 transition-colors"
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 ml-1">Department</label>
                  <input
                    type="text"
                    value={regData.department}
                    onChange={(e) => setRegData(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-white text-sm outline-none focus:border-primary/50 transition-colors"
                    placeholder="e.g. Cyber Crimes Unit"
                  />
                </div>
                <Button
                  onClick={handleRegister}
                  disabled={isLoading}
                  className="w-full h-12 bg-primary text-white font-bold rounded-xl mt-2 hover:bg-primary/90 transition-all"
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
