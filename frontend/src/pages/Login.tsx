import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useThemeStore } from '@/stores/themeStore';
import { LoginCard } from '@/components/auth/LoginCard';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { PerspectiveCamera, Float } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ShieldCheck,
  Link2,
  Search,
  Lock,
  Fingerprint,
  Globe,
  CheckCircle2,
  ArrowRight,
  Zap,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { getEvidenceActor } from '@/lib/ic/actors';
import { getPrincipal } from '@/lib/internetIdentity';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';


/* ─────────────────────────────────────────
   Mini 3-D hero scene (inline — no extra file needed)
───────────────────────────────────────── */
const HeroChainLink = ({
  position,
  color,
  delay = 0,
}: {
  position: [number, number, number];
  color: string;
  delay?: number;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.5 + delay) * 0.3;
      meshRef.current.rotation.y = clock.elapsedTime * 0.25 + delay;
    }
  });
  return (
    <Float speed={1.8} rotationIntensity={0.4} floatIntensity={0.6}>
      <mesh ref={meshRef} position={position}>
        <torusGeometry args={[0.65, 0.18, 20, 36]} />
        <meshStandardMaterial
          color={color}
          metalness={0.85}
          roughness={0.15}
          emissive={color}
          emissiveIntensity={0.3}
        />
      </mesh>
    </Float>
  );
};

const HeroOrb = ({
  position,
  color,
  speed = 1,
}: {
  position: [number, number, number];
  color: string;
  speed?: number;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.elapsedTime * speed * 0.3;
      const s = 1 + Math.sin(clock.elapsedTime * speed * 0.8) * 0.08;
      meshRef.current.scale.setScalar(s);
    }
  });
  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.8}>
      <mesh ref={meshRef} position={position}>
        <icosahedronGeometry args={[0.45, 4]} />
        <meshStandardMaterial
          color={color}
          metalness={0.6}
          roughness={0.2}
          emissive={color}
          emissiveIntensity={0.4}
          transparent
          opacity={0.85}
        />
      </mesh>
    </Float>
  );
};

const HeroParticles = () => {
  const ref = useRef<THREE.Points>(null);
  const count = 280;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
  }
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.018;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#3b82f6" size={0.025} transparent opacity={0.5} sizeAttenuation />
    </points>
  );
};

const HeroScene = () => (
  <div className="w-full h-full">
    <Canvas gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        <PerspectiveCamera makeDefault position={[0, 0, 7]} fov={58} />
        <ambientLight intensity={0.5} />
        <pointLight position={[8, 8, 8]} intensity={1.2} color="#3b82f6" />
        <pointLight position={[-8, -6, -6]} intensity={0.6} color="#8b5cf6" />
        <pointLight position={[0, 6, -4]} intensity={0.4} color="#06b6d4" />

        {/* Main chain */}
        <HeroChainLink position={[-2.6, 0, 0]} color="#3b82f6" delay={0} />
        <HeroChainLink position={[-0.9, 0.35, 0.4]} color="#8b5cf6" delay={1} />
        <HeroChainLink position={[0.8, -0.25, -0.3]} color="#06b6d4" delay={2} />
        <HeroChainLink position={[2.6, 0.1, 0.2]} color="#10b981" delay={3} />

        {/* Accent orbs */}
        <HeroOrb position={[-1.6, 1.3, 0.5]} color="#f59e0b" speed={0.7} />
        <HeroOrb position={[1.6, -1.1, 0.4]} color="#ec4899" speed={1.1} />
        <HeroOrb position={[0, 1.8, -0.8]} color="#6366f1" speed={0.9} />

        <HeroParticles />
      </Suspense>
    </Canvas>
  </div>
);

/* ─────────────────────────────────────────
   Stagger helper
───────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] },
  }),
};

/* ─────────────────────────────────────────
   Feature data
───────────────────────────────────────── */
const features = [
  {
    icon: Link2,
    title: 'Immutable Chain of Custody',
    desc: 'Every handoff, transfer and modification is recorded permanently on-chain. Tamper-proof by design — no record can ever be silently altered.',
    accent: 'text-blue-400',
    glow: 'shadow-blue-500/20',
    border: 'hover:border-blue-500/40',
  },
  {
    icon: ShieldCheck,
    title: 'Cryptographic Verification',
    desc: 'SHA-256 hash proofs accompany every evidence file. Verify integrity in seconds — irrefutable proof for court, audit, or review.',
    accent: 'text-violet-400',
    glow: 'shadow-violet-500/20',
    border: 'hover:border-violet-500/40',
  },
  {
    icon: Lock,
    title: 'Decentralized Identity',
    desc: 'Passwordless DFINITY Internet Identity login. No server-side secrets, no phishing risk — sovereign authentication on the Internet Computer.',
    accent: 'text-cyan-400',
    glow: 'shadow-cyan-500/20',
    border: 'hover:border-cyan-500/40',
  },
  {
    icon: Search,
    title: 'Full Audit Trail',
    desc: 'Every action — submission, transfer, download, scan — generates an immutable audit log. Complete forensic accountability at a glance.',
    accent: 'text-emerald-400',
    glow: 'shadow-emerald-500/20',
    border: 'hover:border-emerald-500/40',
  },
  {
    icon: Zap,
    title: 'QR Code Scanning',
    desc: 'Instantly tag and identify evidence items with QR codes. Field agents scan evidence at the scene — records populate in real time.',
    accent: 'text-amber-400',
    glow: 'shadow-amber-500/20',
    border: 'hover:border-amber-500/40',
  },
  {
    icon: Globe,
    title: 'Web3 Native',
    desc: 'Built entirely on the Internet Computer Protocol — no cloud middleman, no single point of failure. Truly decentralized forensics infrastructure.',
    accent: 'text-pink-400',
    glow: 'shadow-pink-500/20',
    border: 'hover:border-pink-500/40',
  },
];

/* ─────────────────────────────────────────
   Stats
───────────────────────────────────────── */
const stats = [
  { value: '100%', label: 'On-chain records' },
  { value: '0', label: 'Data breaches' },
  { value: '256-bit', label: 'Encryption standard' },
  { value: '∞', label: 'Audit log retention' },
];

/* ─────────────────────────────────────────
   Main component
───────────────────────────────────────── */
const Login = () => {
  const { isDark, setTheme } = useThemeStore();
  const { login: storeLogin } = useAuthStore();
  const {
    handleInternetIdentityLogin,
    isLoading,
    authStatus,
    setAuthStatus,
    logAuditEvent,
  } = useAuth();

  const [regData, setRegData] = useState({ name: '', department: '' });
  const [isRegLoading, setIsRegLoading] = useState(false);

  const handleRegister = async () => {
    if (!regData.name || !regData.department) {
      toast.error('Name and Department are required');
      return;
    }

    setIsRegLoading(true);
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

      storeLogin(userObj);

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
      setIsRegLoading(false);
    }
  };

  useEffect(() => {
    setTheme(isDark);
  }, [isDark, setTheme]);


  const featuresRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: '-80px' });
  const statsInView = useInView(statsRef, { once: true, margin: '-80px' });
  const ctaInView = useInView(ctaRef, { once: true, margin: '-80px' });

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-primary/30 flex flex-col">

      {/* ── AMBIENT GLOWS ── */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-[25%] -left-[10%] w-[55%] h-[55%] rounded-full bg-primary/15 blur-[140px]" />
        <div className="absolute top-[50%] -right-[10%] w-[45%] h-[45%] rounded-full bg-violet-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 w-[40%] h-[30%] rounded-full bg-cyan-500/8 blur-[100px]" />
      </div>

      {/* ══════════════════ NAV ══════════════════ */}
      <motion.nav
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-30 w-full px-6 sm:px-10 lg:px-16 py-5 flex items-center justify-between border-b border-border/30 bg-background/60 backdrop-blur-xl"
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-default">
            Chain of Custody
          </span>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#security" className="hover:text-foreground transition-colors">Security</a>
        </div>
      </motion.nav>

      {/* ══════════════════ HERO ══════════════════ */}
      <section className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-center gap-0 px-6 sm:px-10 lg:px-16 pt-14 pb-10 min-h-[88vh]">

        {/* Left: copy */}
        <div className="flex-1 flex flex-col items-start justify-center max-w-xl z-10">

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="font-heading text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground leading-[1.08] mb-5"
          >
            Digital Custody,{' '}
            <br />
            <span className="bg-gradient-to-r from-primary via-violet-400 to-cyan-400 bg-clip-text text-transparent">
              Cryptographically
            </span>
            <br />
            Secured.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-8 max-w-lg"
          >
            Enterprise-grade blockchain forensics built on the Internet Computer. Immutable evidence chains, decentralized authentication, and complete audit accountability — in one platform.
          </motion.p>

          {/* Hero CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap gap-3"
          >
            <Button
              onClick={handleInternetIdentityLogin}
              size="lg"
              disabled={isLoading}
              className="flex items-center gap-2 bg-foreground text-background rounded-xl px-6 py-4 text-sm font-semibold hover:bg-foreground/90 transition-all shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Fingerprint className="w-4 h-4" />
              )}
              Continue with Internet Identity
              {!isLoading && <ArrowRight className="w-4 h-4 opacity-70" />}
            </Button>
          </motion.div>

          {/* Trust icons */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="mt-8 flex flex-wrap items-center gap-5 text-xs text-muted-foreground/70"
          >
            {['NIST SP 800-101', 'SHA-256 Hashing', 'Zero-Knowledge Auth', 'On-Chain Audit'].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                {t}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Right: 3D canvas */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 w-full max-w-xl lg:max-w-none h-[380px] sm:h-[460px] lg:h-[580px] relative"
        >
          <HeroScene />
        </motion.div>
      </section>

      {/* ══════════════════ STATS STRIP ══════════════════ */}

      {/* ══════════════════ FOOTER ══════════════════ */}
      <footer className="relative z-10 w-full px-6 py-8 border-t border-border/40 bg-card/20 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground/60">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary/60" />
            <span className="font-heading font-semibold text-foreground/70">ForensicChain Protocol</span>
          </div>
          <p>© {new Date().getFullYear()} ForensicChain. Built on the Internet Computer.</p>
          <div className="flex items-center gap-4 text-xs">
            <a href="https://internetcomputer.org" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
              ICP Network
            </a>
            <a href="https://identity.ic0.app" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
              Internet Identity
            </a>
          </div>
        </div>
      </footer>

      <Dialog open={authStatus === 'registering'} onOpenChange={(open) => {
        if (!open) setAuthStatus('idle');
      }}>
        <DialogContent className="sm:max-w-md bg-neutral-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Complete Profile</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Tell us who you are to begin your secure session.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-400">Full Name</label>
              <input
                type="text"
                value={regData.name}
                onChange={(e) => setRegData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-white text-sm outline-none focus:border-primary/50 transition-colors"
                placeholder="Enter your full name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-400">Department</label>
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
              disabled={isRegLoading}
              className="w-full h-12 bg-primary text-white font-bold rounded-xl mt-2 hover:bg-primary/90 transition-all"
            >
              {isRegLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Official Profile'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Login;
