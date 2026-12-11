import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ENABLE_ANIMATIONS } from '../../config/motion';
import { formatINR } from '../../lib/format';

export const DURATIONS = {
  fast: 0.15,
  base: 0.25,
  slow: 0.5,
  countUpMs: 1200,
} as const;

export const EASE_DEFAULT = [0.22, 1, 0.36, 1] as const;

export const SPRINGS = {
  soft: { type: 'spring' as const, stiffness: 220, damping: 26, mass: 0.9 },
  snappy: { type: 'spring' as const, stiffness: 420, damping: 30, mass: 0.7 },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATIONS.base, ease: EASE_DEFAULT },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: DURATIONS.base, ease: EASE_DEFAULT },
  },
  exit: {
    opacity: 0,
    transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: SPRINGS.snappy,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
  },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -16 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATIONS.base, ease: EASE_DEFAULT },
  },
  exit: {
    opacity: 0,
    x: -12,
    transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
  },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 16 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATIONS.base, ease: EASE_DEFAULT },
  },
  exit: {
    opacity: 0,
    x: 12,
    transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
  },
};

export const createStaggerContainer = (staggerChildren = 0.06, delayChildren = 0.02): Variants => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren,
      delayChildren,
    },
  },
});

export const staggerContainer: Variants = createStaggerContainer(0.06, 0.02);

export function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      const isVisible = !document.hidden;
      setVisible(isVisible);
      document.documentElement.classList.toggle('tab-hidden', !isVisible);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return visible;
}

export function useMotionEnabled(): boolean {
  const prefersReduced = useReducedMotion();
  return ENABLE_ANIMATIONS && !prefersReduced;
}

export const AnimatedPage: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const motionEnabled = useMotionEnabled();

  if (!motionEnabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: DURATIONS.base, ease: EASE_DEFAULT }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerList: React.FC<{
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}> = ({ children, className = '', staggerDelay = 0.06 }) => {
  const motionEnabled = useMotionEnabled();

  if (!motionEnabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={createStaggerContainer(staggerDelay, 0.02)}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  spotlight?: boolean;
  liftY?: number;
  variants?: Variants;
  onClick?: () => void;
}> = ({ children, className = '', spotlight = false, liftY = -4, variants = fadeUp, onClick }) => {
  const motionEnabled = useMotionEnabled();
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!spotlight || !motionEnabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--spotlight-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`);
  };

  if (!motionEnabled) {
    return (
      <div ref={cardRef} onClick={onClick} className={`relative ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={cardRef}
      variants={variants}
      whileHover={{
        y: liftY,
        transition: { duration: DURATIONS.fast, ease: EASE_DEFAULT },
      }}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      onMouseMove={spotlight ? handleMouseMove : undefined}
      onClick={onClick}
      className={`group relative overflow-hidden ${className}`}
    >
      {spotlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(320px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), rgba(47, 181, 163, 0.14), transparent 70%)',
          }}
        />
      )}
      {children}
    </motion.div>
  );
};

interface CountUpProps {
  value: number;
  duration?: number;
  format?: 'number' | 'currency' | 'percent';
  formatter?: (val: number) => string;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  value,
  duration = DURATIONS.countUpMs,
  format = 'number',
  formatter,
  className = '',
}) => {
  const motionEnabled = useMotionEnabled();
  const target = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState(motionEnabled ? 0 : target);
  const previousRef = useRef(0);

  useEffect(() => {
    if (!motionEnabled) {
      setDisplayValue(target);
      previousRef.current = target;
      return;
    }

    const startValue = previousRef.current;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Matches cubic-bezier style smooth deceleration
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = startValue + (target - startValue) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
        previousRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration, motionEnabled]);

  const formatOutput = (val: number) => {
    if (formatter) return formatter(val);
    if (format === 'currency') return formatINR(val);
    if (format === 'percent') return `${Math.round(val)}%`;
    return Math.round(val).toLocaleString('en-IN');
  };

  return <span className={`font-tabular ${className}`}>{formatOutput(displayValue)}</span>;
};

interface SkeletonProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const roundedMap: Record<NonNullable<SkeletonProps['rounded']>, string> = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full', rounded = 'lg' }) => {
  const motionEnabled = useMotionEnabled();

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-muted/70 dark:bg-white/[0.06] ${roundedMap[rounded]} ${
        motionEnabled ? 'skeleton-shimmer' : ''
      } ${className}`}
    />
  );
};
