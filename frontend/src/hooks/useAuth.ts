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
      try {
        const auditActor = await getAuditActor();
        const principal = principalText
          ? Principal.fromText(principalText)
          : Principal.anonymous();
        await auditActor.logEvent(eventType, principal, [], details);
      } catch (err) {
        console.error('Failed to log audit event', err);
      }
    },
    [],
  );

  const checkUserStatus = useCallback(async (principal: string) => {
    try {
      const evidenceActor = await getEvidenceActor();
      const userOpt = await evidenceActor.getCurrentUser() as any;

      if (userOpt.length === 0) {
        setAuthStatus('registering');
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
      setAuthStatus('error');
      toast.error('Failed to fetch user profile');
    }
  }, [login, logAuditEvent]);

  const handleInternetIdentityLogin = useCallback(async () => {
    setLoading(true);
    setAuthStatus('checking');

    try {
      const identity = await iiLogin();
      if (identity) {
        const principal = identity.getPrincipal().toString();
        await checkUserStatus(principal);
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
