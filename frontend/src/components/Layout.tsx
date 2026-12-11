import React, { useState, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { CommandPalette } from './CommandPalette';
import { AnimatedPage } from '../lib/motion';

export const Layout: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  React.useEffect(() => {
    // Default mode is dark mode after login
    const savedTheme = localStorage.getItem('healthdekho_theme');
    if (savedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, []);

  React.useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
      setIsScrolled(false);
    }
  }, [location.pathname]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="h-screen h-dvh w-full flex bg-background overflow-hidden fixed inset-0">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative bg-noise-subtle">
        <Navbar
          isScrolled={isScrolled}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        />
        <main
          ref={mainRef}
          onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}
          className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 w-full min-w-0 scrollbar-gutter-stable"
        >
          <div className="max-w-7xl mx-auto w-full min-w-0">
            <AnimatePresence mode="wait">
              <AnimatedPage key={location.pathname}>
                <Outlet />
              </AnimatedPage>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <CommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} />
    </div>
  );
};
