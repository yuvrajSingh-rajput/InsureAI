import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, ShieldCheck, Sparkles, CreditCard, Search, Sun, LogOut, FileCheck2, PlusCircle, ClipboardCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DURATIONS, EASE_DEFAULT, SPRINGS, scaleIn, fadeIn, useMotionEnabled } from '../lib/motion';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const { logout, isAgent } = useAuth();
  const motionEnabled = useMotionEnabled();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        onOpenChange(false);
        return;
      }

      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/') {
        if (
          (e.target instanceof HTMLElement && e.target.isContentEditable) ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        ) {
          return;
        }
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  const runCommand = (command: () => void) => {
    onOpenChange(false);
    command();
  };

  const toggleTheme = () => {
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('healthdekho_theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('healthdekho_theme', 'dark');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={motionEnabled ? fadeIn : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          exit={motionEnabled ? 'exit' : undefined}
          transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-start justify-center pt-10 sm:pt-20 p-3 sm:p-4 cursor-pointer overflow-y-auto"
        >
          <motion.div
            variants={motionEnabled ? scaleIn : undefined}
            initial={motionEnabled ? 'hidden' : false}
            animate={motionEnabled ? 'visible' : undefined}
            exit={motionEnabled ? 'exit' : undefined}
            transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                onOpenChange(false);
              }
            }}
            className="relative w-full max-w-lg rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden cursor-default max-h-[85dvh] flex flex-col my-auto sm:my-0"
          >
            <Command label="Global Command Menu" className="w-full flex flex-col max-h-[85dvh]">
              <div className="flex items-center border-b border-border px-4 py-3 shrink-0">
                <Search className="h-4 w-4 shrink-0 text-primary mr-2.5" />
                <Command.Input
                  autoFocus
                  placeholder="Type a command or jump to screen..."
                  className="w-full bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="text-[10px] bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground font-mono px-1.5 py-0.5 rounded cursor-pointer transition border border-border/50"
                  title="Close (ESC)"
                >
                  ESC
                </button>
              </div>

              <Command.List className="max-h-72 overflow-y-auto p-2 text-xs">
                <Command.Empty className="py-6 text-center text-muted-foreground">No matching commands found.</Command.Empty>

                <Command.Group heading="Navigation" className="text-muted-foreground font-semibold px-2 py-1 text-[11px]">
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/dashboard'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4 text-primary" />
                    <span>Dashboard Overview</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/products'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-600" />
                    <span>Available Insurance Catalog</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/recommendations'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Sparkles className="h-4 w-4 text-indigo-500" />
                    <span>AI Policy Recommendations</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/payments'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <CreditCard className="h-4 w-4 text-emerald-600" />
                    <span>Premium Installments & Schedule</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/claims'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <FileCheck2 className="h-4 w-4 text-cyan-600" />
                    <span>My Registered Claims</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/claims/new'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <PlusCircle className="h-4 w-4 text-teal-600" />
                    <span>File a New Claim (FE-1)</span>
                  </Command.Item>
                  {isAgent && (
                    <Command.Item
                      onSelect={() => runCommand(() => navigate('/claims/review'))}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                      <ClipboardCheck className="h-4 w-4 text-indigo-600" />
                      <span>Claims Review Desk (Agent)</span>
                    </Command.Item>
                  )}
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/search'))}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Search className="h-4 w-4 text-amber-500" />
                    <span>{isAgent ? 'Policy Search (Agent Mode)' : 'Policy Search'}</span>
                  </Command.Item>
                </Command.Group>

                <Command.Group heading="Preferences & Actions" className="text-muted-foreground font-semibold px-2 py-1 text-[11px] mt-2">
                  <Command.Item
                    onSelect={() => runCommand(toggleTheme)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Sun className="h-4 w-4 text-amber-500" />
                    <span>Toggle Light / Dark Theme</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(logout)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out Account</span>
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
