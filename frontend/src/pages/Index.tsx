import React, { useEffect, useState, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LoginCard } from '@/components/auth/LoginCard';

const RingScene = React.lazy(() => import('@/components/hero/RingScene'));

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }
  componentDidCatch(error: any, errorInfo: any) {
    console.warn("RingScene WebGL Error caught:", error);
  }
  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function Index() {
  const [introDone, setIntroDone] = useState(false);
  const { handleInternetIdentityLogin, authStatus, setAuthStatus, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authStatus === 'authenticated') {
      navigate('/dashboard');
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIntroDone(true);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative h-screen overflow-hidden bg-white font-sans text-ink">
      
      {/* Background Wash */}
      <div 
        className="absolute inset-0 -z-10 pointer-events-none"
        style={{
          background: `
            radial-gradient(1200px 600px at 15% 0%, #EEF2FF 0%, transparent 60%),
            radial-gradient(900px 500px at 85% 20%, #F5F3FF 0%, transparent 65%),
            #FFFFFF
          `
        }}
      />

      {/* Grain Layer */}
      <div 
        className="absolute inset-0 -z-10 opacity-[0.035] mix-blend-multiply pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />

      {/* Intro Curtain */}
      <AnimatePresence>
        {!introDone && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy"
            exit={{ x: "-100%" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-electric opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-electric"></span>
              </span>
              <span className="text-white uppercase tracking-widest font-bold text-sm">
                Chain of Custody
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav Header */}
      <header>
        <div className="max-w-7xl mx-auto py-6 px-6 md:px-10 flex justify-between items-center">
          <span className="font-semibold text-sm tracking-tight text-ink">Chain of Custody</span>
          <button 
            onClick={handleInternetIdentityLogin}
            className="text-sm font-medium text-ink/70 hover:text-ink transition-colors"
          >
            Security
          </button>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-transparent via-ink/10 to-transparent" />
      </header>

      {/* Hero Grid */}
      <main className="max-w-7xl mx-auto px-6 md:px-10 pb-20 pt-12 md:pt-20 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        
        {/* Left Column (Headline) */}
        <div className="flex flex-col relative z-10">
          <h1 className="font-display font-semibold leading-[1.02] tracking-[-0.03em] text-[44px] md:text-[72px] text-ink">
            <div className="overflow-hidden pb-2">
              <motion.span 
                className="inline-block"
                initial={{ y: 24, opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : {}}
                transition={{ duration: 0.6, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
              >
                Digital&nbsp;
              </motion.span>
              <motion.span 
                className="inline-block"
                initial={{ y: 24, opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : {}}
                transition={{ duration: 0.6, delay: 0.96, ease: [0.22, 1, 0.36, 1] }}
              >
                Custody,
              </motion.span>
            </div>
            
            <div className="overflow-hidden pb-2">
              <motion.span 
                className="inline-block bg-clip-text text-transparent"
                style={{ backgroundImage: "var(--gradient-headline)" }}
                initial={{ y: 24, opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : {}}
                transition={{ duration: 0.6, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
              >
                Cryptographically
              </motion.span>
            </div>

            <div className="overflow-hidden pb-2">
              <motion.span 
                className="inline-block"
                initial={{ y: 24, opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : {}}
                transition={{ duration: 0.6, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
              >
                Secured.
              </motion.span>
            </div>
          </h1>

          <motion.p 
            className="max-w-xl text-ink/70 text-base md:text-[17px] mt-6 leading-relaxed"
            initial={{ opacity: 0 }}
            animate={introDone ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 1.35 }}
          >
            Enterprise-grade blockchain forensics built on the Internet Computer. Immutable evidence chains, decentralized authentication, and complete audit accountability — in one platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={introDone ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 1.5 }}
            className="mt-8"
          >
            <button 
              onClick={handleInternetIdentityLogin}
              className="group inline-flex items-center gap-3 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-white transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-electric/30 hover:bg-navy"
              style={{
                boxShadow: "0 10px 30px -10px rgba(10,31,114,0.5)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "0 18px 40px -12px rgba(59,130,246,0.6)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "0 10px 30px -10px rgba(10,31,114,0.5)";
              }}
            >
              <Fingerprint className="h-4 w-4" />
              {authStatus === 'checking' ? 'Authenticating...' : 'Continue with Internet Identity'}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </motion.div>

          <motion.div 
            className="mt-10 flex items-center gap-3"
            initial={{ opacity: 0 }}
            animate={introDone ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 1.7 }}
          >
            <span className="text-xs uppercase tracking-[0.14em] font-semibold text-ink/50">Immutable</span>
            <span className="h-1 w-1 rounded-full bg-ink/20" />
            <span className="text-xs uppercase tracking-[0.14em] font-semibold text-ink/50">Decentralized</span>
            <span className="h-1 w-1 rounded-full bg-ink/20" />
            <span className="text-xs uppercase tracking-[0.14em] font-semibold text-ink/50">Auditable</span>
          </motion.div>
        </div>

        {/* Right Column (Rings) */}
        <div className="relative h-[420px] md:h-[560px] w-full">
          {/* Blurred Glow */}
          <div 
            className="absolute inset-8 -z-10 rounded-full blur-3xl opacity-60"
            style={{
              background: "radial-gradient(closest-side, rgba(59,130,246,0.35), rgba(34,211,238,0.15) 60%, transparent 75%)"
            }}
          />
          
          {/* 3D Canvas */}
          <Suspense fallback={null}>
            <ErrorBoundary>
              <RingScene />
            </ErrorBoundary>
          </Suspense>
        </div>

      </main>

      {/* Auth Modal Overlay */}
      <AnimatePresence>
        {(authStatus === 'registering' || authStatus === 'awaiting_approval') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-white/40 backdrop-blur-xl p-4"
          >
            <div className="relative w-full max-w-[420px] shadow-2xl rounded-3xl overflow-hidden border border-border/20">
              <LoginCard
                authStatus={authStatus}
                setAuthStatus={setAuthStatus}
                isLoading={isLoading}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
