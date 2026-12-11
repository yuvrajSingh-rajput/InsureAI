import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EASE_DEFAULT, useMotionEnabled } from '../../lib/motion';

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  side = 'top',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const motionEnabled = useMotionEnabled();

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={motionEnabled ? { opacity: 0, scale: 0.94, y: side === 'top' ? 4 : -4 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={motionEnabled ? { opacity: 0, scale: 0.94, y: side === 'top' ? 3 : -3 } : undefined}
            transition={{ duration: 0.12, ease: EASE_DEFAULT }}
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-popover/95 bg-card border border-border shadow-xl text-[11px] font-medium text-foreground whitespace-nowrap backdrop-blur-md ${
              side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};
