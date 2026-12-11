import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsFetching } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { DURATIONS, EASE_DEFAULT, useMotionEnabled } from '../lib/motion';

export const TopLoadingBar: React.FC = () => {
  const location = useLocation();
  const isFetching = useIsFetching();
  const motionEnabled = useMotionEnabled();
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    setRouteLoading(true);
    const timer = setTimeout(() => setRouteLoading(false), 320);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const active = routeLoading || isFetching > 0;

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-0.5 overflow-hidden">
      <AnimatePresence>
        {active && (
          <motion.div
            key="top-loading-bar"
            initial={{ scaleX: 0.05, opacity: 1 }}
            animate={{ scaleX: isFetching > 0 ? 0.72 : 1, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: motionEnabled ? DURATIONS.fast : 0 } }}
            transition={{
              duration: motionEnabled ? DURATIONS.slow : 0,
              ease: EASE_DEFAULT,
            }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full bg-gradient-to-r from-teal-400 via-emerald-400 to-indigo-500 shadow-[0_0_8px_rgba(47,181,163,0.65)]"
          />
        )}
      </AnimatePresence>
    </div>
  );
};
