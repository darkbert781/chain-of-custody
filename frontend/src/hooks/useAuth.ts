import { useState, useCallback, useEffect } from 'react';
import { login as iiLogin, isAuthenticated as checkAuth, getPrincipal } from '@/lib/internetIdentity';
import { getAuditActor, getEvidenceActor } from '@/lib/ic/actors';
import { useAuthStore } from '@/stores/authStore';
import { Principal } from '@dfinity/principal';
import { toast } from 'sonner';

export type AuthStatus = 'idle' | 'checking' | 'registering' | 'awaiting_approval' | 'authenticated' | 'error';

export const useAuth = () => {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('idle');
  const { login, setLoading, isLoading } = useAuthStore();

  const logAuditEvent = useCallback(
    async (eventType: string, principalText: string | null, details: string) => {
      // The frontend is unauthorized to write directly to the immutable audit log.
      // All auditing is securely handled by the Evidence Canister backend.
      console.log(`[Frontend Audit Placeholder] ${eventType}: ${details}`);
    },
    [],
  );

  const checkUserStatus = useCallback(async (principal: string, fromExplicitLogin = false) => {
    try {
      const evidenceActor = await getEvidenceActor();
      const userOpt = await evidenceActor.getCurrentUser() as any;

      if (userOpt.length === 0) {
        // Only show the registration form if the user explicitly clicked login.
        // On a silent page-load check, just go back to idle so the landing page shows normally.
        if (fromExplicitLogin) {
          setAuthStatus('registering');
        } else {
          setAuthStatus('idle');
        }
        return;
      }

      const userData = userOpt[0];
      const userObj = {
        principal,
        name: userData.name,
        department: userData.department,
        role: Object.keys(userData.role)[0].toLowerCase(),
        isActive: userData.isActive,
      };

      if (!userData.isActive) {
        setAuthStatus('awaiting_approval');
        login(userObj);
        return;
      }

      login(userObj);
      setAuthStatus('authenticated');
      await logAuditEvent('login_success', principal, 'User session established');
    } catch (error) {
      console.error('Finalizing auth error:', error);
      setAuthStatus('idle');
    }
  }, [login, logAuditEvent]);

  const handleInternetIdentityLogin = useCallback(async () => {
    setLoading(true);
    setAuthStatus('checking');

    try {
      const identity = await iiLogin();
      if (identity) {
        const principal = identity.getPrincipal().toString();
        await checkUserStatus(principal, true); // explicit login — show registration form if new user
      } else {
        throw new Error('Authentication cancelled or failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setAuthStatus('error');
      toast.error('Authentication failed');
      setTimeout(() => setAuthStatus('idle'), 2000);
    } finally {
      setLoading(false);
    }
  }, [setLoading, checkUserStatus]);

  useEffect(() => {
    const checkExistingAuth = async () => {
      if (authStatus !== 'idle') return;
      setAuthStatus('checking');
      try {
        const authenticated = await checkAuth();
        if (authenticated) {
          const principal = await getPrincipal();
          if (principal) {
            await checkUserStatus(principal);
            return;
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
      }
      setAuthStatus('idle');
    };
    checkExistingAuth();
  }, [checkUserStatus]);

  return {
    authStatus,
    setAuthStatus,
    isLoading,
    handleInternetIdentityLogin,
    checkUserStatus,
    logAuditEvent
  };
};
