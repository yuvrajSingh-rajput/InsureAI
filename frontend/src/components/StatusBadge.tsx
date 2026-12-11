import React from 'react';
import { motion } from 'framer-motion';
import { DURATIONS, EASE_DEFAULT, useMotionEnabled } from '../lib/motion';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const motionEnabled = useMotionEnabled();
  const s = status ? status.toUpperCase() : '';

  let config = {
    bg: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700/80',
    dot: 'bg-slate-400 dark:bg-slate-400',
    ping: 'bg-slate-400',
    pulse: false,
  };

  if (s === 'ACTIVE' || s === 'PAID' || s === 'HIGH' || s === 'APPROVED' || s === 'COMPLIANT' || s === 'VALID' || s === 'AVAILABLE') {
    config = {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
      dot: 'bg-emerald-500 dark:bg-emerald-400',
      ping: 'bg-emerald-400',
      pulse: s === 'ACTIVE',
    };
  } else if (s === 'PARTIALLY_PAID' || s === 'MEDIUM' || s === 'PENDING_DOCUMENTS') {
    config = {
      bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
      dot: 'bg-amber-500 dark:bg-amber-400',
      ping: 'bg-amber-400',
      pulse: s === 'PENDING_DOCUMENTS',
    };
  } else if (s === 'OVERDUE' || s === 'LAPSED' || s === 'CANCELLED' || s === 'REJECTED' || s === 'NON_COMPLIANT' || s === 'INVALID' || s === 'NOT_AVAILABLE') {
    config = {
      bg: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30',
      dot: 'bg-rose-500 dark:bg-rose-400',
      ping: 'bg-rose-400',
      pulse: s === 'OVERDUE',
    };
  } else if (s === 'PENDING_REVIEW') {
    config = {
      bg: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
      dot: 'bg-indigo-500 dark:bg-indigo-400',
      ping: 'bg-indigo-400',
      pulse: true,
    };
  } else if (s === 'FULLY_PAID') {
    config = {
      bg: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
      dot: 'bg-teal-500 dark:bg-teal-400',
      ping: 'bg-teal-400',
      pulse: false,
    };
  } else if (s === 'PENDING' || s === 'LOW') {
    config = {
      bg: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
      dot: 'bg-sky-500 dark:bg-sky-400',
      ping: 'bg-sky-400',
      pulse: s === 'PENDING',
    };
  }

  return (
    <motion.span
      layout={motionEnabled}
      transition={{ duration: DURATIONS.base, ease: EASE_DEFAULT }}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-xs transition-colors duration-300 whitespace-nowrap ${config.bg}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {config.pulse && motionEnabled && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ping}`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 transition-colors duration-300 ${config.dot}`} />
      </span>
      <span>{status.replace(/_/g, ' ')}</span>
    </motion.span>
  );
};
