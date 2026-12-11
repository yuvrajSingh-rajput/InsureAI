import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, ShieldCheck, Sparkles, CreditCard, Search, HeartPulse, X, FileCheck2, ClipboardCheck, LifeBuoy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DURATIONS, EASE_DEFAULT, SPRINGS, createStaggerContainer, fadeUp, useMotionEnabled } from '../lib/motion';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  collapsed?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile, collapsed = false }) => {
  const { isAgent } = useAuth();
  const location = useLocation();
  const motionEnabled = useMotionEnabled();

  // Close mobile drawer on route change
  useEffect(() => {
    if (mobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  }, [location.pathname]);

  // Trap escape key on mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Available Policies', path: '/products', icon: ShieldCheck },
    { name: 'AI Recommendations', path: '/recommendations', icon: Sparkles },
    { name: 'Premium Payments', path: '/payments', icon: CreditCard },
    ...(isAgent
      ? [
          { name: 'Claims Review', path: '/claims/review', icon: ClipboardCheck },
          { name: 'Policy Search (Agent)', path: '/search', icon: Search },
        ]
      : [
          { name: 'Claims', path: '/claims', icon: FileCheck2 },
          { name: 'Policy Search', path: '/search', icon: Search },
        ]),
  ];

  const renderNavContent = (isMobile: boolean) => {
    const isCollapsedRail = !isMobile && collapsed;

    return (
      <>
        <div className={`h-16 flex items-center ${isCollapsedRail ? 'justify-center px-2' : 'justify-between px-6'} border-b border-border shrink-0`}>
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={motionEnabled ? { scale: 1.06, rotate: 3 } : undefined}
              transition={SPRINGS.snappy}
              className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-indigo-600 flex items-center justify-center text-white shadow-md shadow-primary/20 shrink-0"
            >
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </motion.div>
            {!isCollapsedRail && (
              <div className="min-w-0">
                <span className="font-display font-extrabold text-lg text-foreground tracking-tight block truncate">InsureAI</span>
                <span className="block text-[10px] text-primary dark:text-primary font-semibold uppercase tracking-wider truncate">Intelligent AI Suite</span>
              </div>
            )}
          </div>
          {isMobile && onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
              title="Close Menu"
              aria-label="Close Navigation Menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <motion.nav
          variants={motionEnabled ? createStaggerContainer(0.05, 0.04) : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          className={`p-4 space-y-1.5 flex-1 overflow-y-auto ${isCollapsedRail ? 'px-2' : ''}`}
        >
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/dashboard' && location.pathname.startsWith(item.path));

            return (
              <motion.div key={item.path} variants={motionEnabled ? fadeUp : undefined}>
                <NavLink
                  to={item.path}
                  title={isCollapsedRail ? item.name : undefined}
                  onClick={() => {
                    if (isMobile && onCloseMobile) {
                      onCloseMobile();
                    }
                  }}
                  className={`group relative flex items-center ${
                    isCollapsedRail ? 'justify-center px-2' : 'gap-3 px-3.5'
                  } py-2.5 rounded-xl text-xs font-semibold transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                    isActive
                      ? 'text-primary dark:text-primary font-bold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/60 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId={isMobile ? 'activeMobileSidebarIndicator' : 'activeSidebarIndicator'}
                      transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
                      className="absolute inset-0 bg-emerald-500/10 dark:bg-teal-400/15 rounded-xl border border-teal-500/25 dark:border-teal-400/30 shadow-[inset_3px_0_0_0_hsl(var(--primary)),0_0_16px_-4px_rgba(47,181,163,0.28)]"
                    />
                  )}
                  <item.icon
                    className={`h-4 w-4 relative z-10 shrink-0 transition-transform duration-150 group-hover:scale-110 group-hover:translate-x-0.5 ${
                      isActive ? 'text-primary dark:text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                    aria-hidden="true"
                  />
                  {!isCollapsedRail && <span className="relative z-10 truncate">{item.name}</span>}
                </NavLink>
              </motion.div>
            );
          })}
        </motion.nav>

        {/* Need Help Card / Pin to bottom with mt-auto */}
        <div className="p-3 xl:p-4 border-t border-border shrink-0 mt-auto">
          {isCollapsedRail ? (
            <div className="flex justify-center">
              <a
                href="mailto:support@insureai.example?subject=InsureAI%20support%20request"
                className="h-10 w-10 rounded-xl bg-secondary hover:bg-secondary/80 text-secondary-foreground flex items-center justify-center transition border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                title="Need help?"
                aria-label="Need help? Contact support"
              >
                <div className="h-7 w-7 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                  <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                </div>
              </a>
            </div>
          ) : (
            <>
              <div className="hidden [@media(min-height:640px)]:block">
                <div className="rounded-xl bg-card/80 backdrop-blur-sm border border-border p-4 shadow-xs hover:border-primary/30 transition-colors">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="h-7 w-7 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
                      <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h4 className="font-semibold text-sm text-foreground">Need help?</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                    Our support team is here Mon to Sat, 9 am to 6 pm.
                  </p>
                  <a
                    href="mailto:support@insureai.example?subject=InsureAI%20support%20request"
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-secondary hover:bg-secondary/80 text-secondary-foreground text-xs font-semibold transition border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    aria-label="Contact support"
                  >
                    Contact support
                  </a>
                </div>
                <p className="text-xs text-muted-foreground text-center mt-3">© 2026 InsureAI</p>
              </div>

              <div className="block [@media(min-height:640px)]:hidden">
                <a
                  href="mailto:support@insureai.example?subject=InsureAI%20support%20request"
                  className="h-10 w-10 mx-auto rounded-xl bg-secondary hover:bg-secondary/80 text-secondary-foreground flex items-center justify-center transition border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  title="Need help?"
                  aria-label="Need help? Contact support"
                >
                  <div className="h-7 w-7 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                    <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                  </div>
                </a>
              </div>
            </>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      <aside className={`hidden lg:flex ${collapsed ? 'w-20' : 'w-64'} border-r border-border bg-card/95 backdrop-blur-md flex-col shrink-0 h-full z-30 overflow-hidden transition-all duration-200`}>
        {renderNavContent(false)}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={motionEnabled ? SPRINGS.soft : { duration: 0 }}
              className="relative w-72 max-w-[85vw] bg-card border-r border-border flex flex-col h-full z-10 shadow-2xl overflow-hidden"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
