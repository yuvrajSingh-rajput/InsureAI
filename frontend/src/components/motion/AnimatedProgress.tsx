import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface AnimatedProgressProps {
  value: number; // 0 to 100
  className?: string;
  barClassName?: string;
}

export const AnimatedProgress: React.FC<AnimatedProgressProps> = ({
  value,
  className = 'h-2 w-full bg-secondary rounded-full overflow-hidden',
  barClassName = 'h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full',
}) => {
  const shouldReduceMotion = useReducedMotion();
  const safeValue = Math.min(Math.max(value, 0), 100);

  return (
    <div className={className}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${safeValue}%` }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={barClassName}
      />
    </div>
  );
};
