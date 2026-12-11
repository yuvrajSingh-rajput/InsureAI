import React from 'react';
import { motion } from 'framer-motion';
import { DURATIONS, EASE_DEFAULT, useMotionEnabled } from '../../lib/motion';

interface EmptyStateProps {
  illustration: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  illustration,
  title,
  description,
  action,
  className = '',
}) => {
  const motionEnabled = useMotionEnabled();

  return (
    <motion.div
      initial={motionEnabled ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATIONS.base, ease: EASE_DEFAULT }}
      className={`p-10 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className={motionEnabled ? 'animate-float-gentle inline-flex items-center justify-center' : 'inline-flex items-center justify-center'}>
        {illustration}
      </div>
      <h4 className="font-display font-bold text-foreground text-base mt-2">{title}</h4>
      <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </motion.div>
  );
};
