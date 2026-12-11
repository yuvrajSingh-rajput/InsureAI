import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Sun, Moon, Search, Command, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { DURATIONS, EASE_DEFAULT, SPRINGS, useMotionEnabled } from '../lib/motion';

interface NavbarProps {
  onOpenCommandPalette: () => void;
  onToggleMobileNav?: () => void;
  isScrolled?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCommandPalette,
  onToggleMobileNav,
  isScrolled = false,
}) => {
  const { user, logout } = useAuth();
  const motionEnabled = useMotionEnabled();
  const [dark, setDark] = React.useState(() => document.documentElement.classList.contains('dark'));

  React.useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('healthdekho_theme', 'light');
      setDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('healthdekho_theme', 'dark');
      setDark(true);
    }
  };

  const getInitials = (name: string) => {
    return name ? name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
  };

  return (
    <header
      className={`h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shrink-0 backdrop-blur-md transition-all duration-200 ${
        isScrolled
          ? 'bg-card/90 border-b border-border shadow-card'
          : 'bg-card/65 border-b border-transparent'
      }`}
    >
      {/* Left: Hamburger (Mobile) + Expandable Search / Command Palette Trigger */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleMobileNav && (
          <motion.button
            type="button"
            whileTap={motionEnabled ? { scale: 0.94 } : undefined}
            onClick={onToggleMobileNav}
            className="p-2 rounded-xl border border-border bg-card hover:bg-accent text-muted-foreground hover:text-foreground lg:hidden cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            title="Open Menu"
            aria-label="Open Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </motion.button>
        )}

        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="group flex items-center justify-between gap-2 px-3 py-1.5 sm:w-64 sm:focus-visible:w-80 sm:hover:w-72 rounded-xl border border-border bg-secondary/50 hover:bg-secondary/80 text-xs text-muted-foreground transition-all duration-200 shadow-xs cursor-pointer truncate focus-visible:outline-none focus-visible:border-teal-500/70 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:shadow-[0_0_20px_rgba(47,181,163,0.22)]"
          title="Search & Command Palette (⌘K)"
          aria-label="Open quick search and command palette"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 shrink-0 group-hover:text-primary transition-colors" />
            <span className="hidden sm:inline truncate">Quick search & navigation...</span>
            <span className="inline sm:hidden">Search</span>
          </span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 ml-2 font-mono text-[10px] bg-card px-1.5 py-0.5 rounded-md border border-border text-muted-foreground shrink-0">
            <Command className="h-3 w-3" /> K
          </kbd>
        </button>
      </div>

      {/* Right Controls: Theme Toggle & User Avatar */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <motion.button
          type="button"
          whileHover={motionEnabled ? { y: -1 } : undefined}
          whileTap={motionEnabled ? { scale: 0.93 } : undefined}
          onClick={toggleTheme}
          className="relative h-9 w-9 flex items-center justify-center rounded-xl border border-border bg-card hover:bg-accent hover:border-primary/40 text-muted-foreground hover:text-foreground transition shadow-xs cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 overflow-hidden"
          title="Toggle Light / Dark Mode"
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {dark ? (
              <motion.span
                key="sun"
                initial={motionEnabled ? { rotate: -65, scale: 0.6, opacity: 0 } : false}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={motionEnabled ? { rotate: 65, scale: 0.6, opacity: 0 } : undefined}
                transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
                className="flex items-center justify-center"
              >
                <Sun className="h-4 w-4 text-amber-400" />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={motionEnabled ? { rotate: 65, scale: 0.6, opacity: 0 } : false}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={motionEnabled ? { rotate: -65, scale: 0.6, opacity: 0 } : undefined}
                transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
                className="flex items-center justify-center"
              >
                <Moon className="h-4 w-4 text-slate-700" />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        {user && (
          <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-border shrink-0">
            <motion.div
              whileHover={motionEnabled ? { y: -2, scale: 1.04 } : undefined}
              transition={SPRINGS.snappy}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-primary/20 shrink-0 select-none cursor-default"
            >
              {getInitials(user.fullName)}
            </motion.div>
            <div className="text-left hidden md:block max-w-[160px] lg:max-w-[200px]">
              <div className="text-xs font-bold text-foreground leading-tight truncate">{user.fullName}</div>
              <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <span className="truncate">{user.email}</span>
                <span className="px-1.5 py-0.5 rounded font-bold uppercase text-primary text-[9px] shrink-0 border border-primary/25 bg-gradient-to-r from-primary/10 via-teal-400/25 to-primary/10 animate-shimmer-badge">
                  {user.role}
                </span>
              </div>
            </div>
            <motion.button
              type="button"
              whileHover={motionEnabled ? { y: -1 } : undefined}
              whileTap={motionEnabled ? { scale: 0.94 } : undefined}
              onClick={logout}
              className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/60"
              title="Logout"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </motion.button>
          </div>
        )}
      </div>
    </header>
  );
};
