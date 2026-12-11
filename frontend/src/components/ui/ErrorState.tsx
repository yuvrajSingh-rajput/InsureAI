import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { DURATIONS, EASE_DEFAULT, SPRINGS, useMotionEnabled } from '../../lib/motion';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Try Again',
  className = '',
}) => {
  const motionEnabled = useMotionEnabled();

  return (
    <motion.div
      role="alert"
      initial={motionEnabled ? { opacity: 0, x: 0, y: 8 } : false}
      animate={
        motionEnabled
          ? {
              opacity: 1,
              y: 0,
              x: [0, -6, 6, -4, 4, 0],
            }
          : { opacity: 1 }
      }
      transition={
        motionEnabled
          ? {
              opacity: { duration: DURATIONS.base, ease: EASE_DEFAULT },
              y: { duration: DURATIONS.base, ease: EASE_DEFAULT },
              x: { duration: 0.4, ease: 'easeInOut', delay: 0.05 },
            }
          : { duration: 0 }
      }
      className={`p-6 sm:p-8 rounded-2xl border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/20 backdrop-blur-md text-center flex flex-col items-center justify-center gap-3 shadow-card ${className}`}
    >
      <div className="h-12 w-12 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-sm font-display font-bold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <motion.button
          type="button"
          whileHover={motionEnabled ? { y: -1 } : undefined}
          whileTap={motionEnabled ? { scale: 0.97 } : undefined}
          transition={SPRINGS.snappy}
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>{retryLabel}</span>
        </motion.button>
      )}
    </motion.div>
  );
};
