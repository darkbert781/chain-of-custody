import { ReactNode, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileBox,
  Users,
  FileText,
  Upload,
  RefreshCw,
  Search,
  BarChart3,
  FileSpreadsheet,
  ShieldCheck,
  Settings,
  HelpCircle,
  Menu,
  X,
  Bell,
  LogOut,
  Shield,
  FolderOpen,
  Milestone,
  MessageSquare,
  Timer,
  BrainCircuit,
  Link as LinkIcon,
  Map,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/stores/authStore';
import { logout as iiLogout } from '@/lib/internetIdentity';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CommandMenu } from './CommandMenu';
import { Search as SearchIcon } from 'lucide-react';

interface NavItem {
  icon: typeof LayoutDashboard;
  label: string;
  route: string;
  roles?: string[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', route: '/dashboard' },
      { icon: FileBox, label: 'Evidence Registry', route: '/evidence' },
      { icon: Upload, label: 'Case Entry', route: '/submit', roles: ['admin', 'investigator'] },
      { icon: FolderOpen, label: 'Case Management', route: '/cases', roles: ['admin', 'investigator'] },
    ],
  },
  {
    title: 'Investigation',
    items: [
      { icon: Search, label: 'Forensic Search', route: '/search' },
      { icon: ShieldCheck, label: 'Verification', route: '/verify', roles: ['admin', 'auditor'] },
      { icon: BarChart3, label: 'Analytics', route: '/analytics', roles: ['admin', 'auditor'] },
      { icon: Milestone, label: 'Evidence Timeline', route: '/timeline' },
      { icon: BrainCircuit, label: 'AI Anomaly Detection', route: '/anomaly', roles: ['admin', 'auditor'] },
    ],
  },
  {
    title: 'Chain of Custody',
    items: [
      { icon: Users, label: 'Custody Matrix', route: '/custody' },
      { icon: RefreshCw, label: 'Transfer Protocol', route: '/transfer', roles: ['admin', 'investigator'] },
      { icon: FileText, label: 'Audit Trail', route: '/audit', roles: ['admin', 'auditor'] },
      { icon: MessageSquare, label: 'Investigator Notes', route: '/notes', roles: ['admin', 'investigator'] },
      { icon: Timer, label: 'Retention Policy', route: '/retention', roles: ['admin'] },
    ],
  },
  {
    title: 'Output & System',
    items: [
      { icon: FileSpreadsheet, label: 'Final Reports', route: '/reports', roles: ['admin', 'auditor', 'investigator'] },
      { icon: LinkIcon, label: 'CoC Explorer', route: '/explorer' },
      { icon: Bell, label: 'Notifications', route: '/notifications' },
      { icon: Settings, label: 'Settings', route: '/settings', roles: ['admin'] },
      { icon: HelpCircle, label: 'Support', route: '/help' },
    ],
  },
];

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  useEffect(() => {
    // Read unread count from localStorage (written by Notifications page)
    const dismissed = (() => { try { return JSON.parse(localStorage.getItem('forensicchain_dismissed_notifications') || '[]'); } catch { return []; } })();
    // We don't know total without fetching; show a static badge if any non-dismissed exist
    const stored = localStorage.getItem('forensicchain_notif_count');
    setNotifCount(stored ? Math.max(0, Number(stored) - dismissed.length) : 0);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await iiLogout();
      logout();
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      logout();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(true)}
            className="-ml-2"
          >
            <Menu className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
              <Shield className="w-4 h-4" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => (window as any).dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}>
            <SearchIcon className="w-5 h-5 text-muted-foreground" />
          </Button>
          <ThemeToggle />
          <Button variant="ghost" size="icon">
            <Bell className="w-5 h-5 text-muted-foreground" />
          </Button>
        </div>
      </header>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-[280px] bg-sidebar border-r border-sidebar-border z-50 shadow-2xl flex flex-col"
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
                <div className="flex items-center gap-2">
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMenuOpen(false)}
                  className="-mr-2 text-sidebar-foreground/60 hover:text-sidebar-foreground"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-8">
                {navSections.map((section) => (
                  <div key={section.title}>
                    <h3 className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-3 px-3">
                      {section.title}
                    </h3>
                    <div className="space-y-1">
                      {section.items.filter(item => !item.roles || (user?.role && item.roles.includes(user.role))).map((item) => {
                        const isActive = location.pathname === item.route;
                        return (
                          <Link
                            key={item.route}
                            to={item.route}
                            onClick={() => setMobileMenuOpen(false)}
                            className={cn(
                              'flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium',
                              isActive
                                ? 'bg-primary/10 text-primary'
                                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                            )}
                          >
                            <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-sidebar-foreground/50")} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:flex fixed left-0 top-0 bottom-0 flex-col bg-sidebar border-r border-border transition-all duration-300 z-40',
          sidebarOpen ? 'w-[280px]' : 'w-[80px]'
        )}
      >
        {/* Logo & Toggle Header */}
        <div className="h-20 flex items-center px-6 border-b border-border bg-sidebar/50">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3 overflow-hidden">
              {sidebarOpen && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="font-heading font-bold text-[17px] tracking-tight text-sidebar-foreground truncate"
                >
                  ForensicChain
                </motion.span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={cn(
                "text-sidebar-foreground/40 hover:text-primary hover:bg-primary/10 transition-all",
                !sidebarOpen && "mx-auto"
              )}
            >
              <Menu className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-8 no-scrollbar">
          {navSections.map((section) => (
            <div key={section.title}>
              {sidebarOpen && (
                <h3 className="text-[10px] font-black text-sidebar-foreground/30 uppercase tracking-[0.2em] mb-3 px-3 transition-opacity">
                  {section.title}
                </h3>
              )}
              <div className="space-y-1">
                {section.items.filter(item => !item.roles || (user?.role && item.roles.includes(user.role))).map((item) => {
                  const isActive = location.pathname === item.route;
                  return (
                    <Link
                      key={item.route}
                      to={item.route}
                      className={cn(
                        'flex items-center px-3 py-2 rounded-md transition-colors text-sm font-medium relative group',
                        sidebarOpen ? 'justify-start gap-3' : 'justify-center',
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                      )}
                      title={!sidebarOpen ? item.label : undefined}
                    >
                      <item.icon className={cn("w-[18px] h-[18px] shrink-0", isActive ? "text-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground")} />
                      {sidebarOpen && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-border">
          <div
            className={cn(
              'flex items-center',
              sidebarOpen ? 'justify-between' : 'justify-center'
            )}
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              {sidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-sidebar-foreground truncate">
                    {user?.name || 'User'}
                  </p>
                  <p className="text-xs text-sidebar-foreground/50 truncate capitalize">
                    {user?.role || 'investigator'}
                  </p>
                </div>
              )}
            </div>
            {sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-sidebar-foreground/50 hover:text-destructive shrink-0"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div
        className={cn(
          'transition-all duration-300 flex-1 flex flex-col',
          sidebarOpen ? 'lg:ml-[280px]' : 'lg:ml-[80px]'
        )}
      >
        {/* Desktop header */}
        <header className="hidden lg:flex h-16 items-center justify-between px-8 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold text-foreground tracking-tight">
              {navSections.flatMap(s => s.items).find(i => i.route === location.pathname)?.label || 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              className="hidden md:flex items-center gap-2 text-muted-foreground h-9 px-3 border-border/50 bg-background/50 hover:bg-background/80 transition-all"
              onClick={() => {
                const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
                document.dispatchEvent(event);
              }}
            >
              <SearchIcon className="w-4 h-4" />
              <span className="text-xs">Search...</span>
              <kbd className="ml-2 pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                <span className="text-xs">⌘</span>K
              </kbd>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground"
              onClick={() => navigate('/notifications')}>
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full outline outline-2 outline-background" />
            </Button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8 animate-fade-in w-full">
          {children}
        </main>
      </div>

      {/* Global Command Menu */}
      <CommandMenu />
    </div>
  );
};
