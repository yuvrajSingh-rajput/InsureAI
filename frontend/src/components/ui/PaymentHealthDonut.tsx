import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeartPulse } from 'lucide-react';
import { CountUp, DURATIONS, EASE_DEFAULT, SPRINGS, useMotionEnabled } from '../../lib/motion';
import { formatINR } from '../../lib/format';

interface PaymentHealthDonutProps {
  paid: number;
  remaining: number;
}

export const PaymentHealthDonut: React.FC<PaymentHealthDonutProps> = ({ paid, remaining }) => {
  const motionEnabled = useMotionEnabled();
  const [hoveredSegment, setHoveredSegment] = useState<'paid' | 'remaining' | null>(null);

  const safePaid = Math.max(0, Number(paid) || 0);
  const safeRemaining = Math.max(0, Number(remaining) || 0);
  const total = safePaid + safeRemaining;
  const truePercent = total > 0 ? Math.round((safePaid / total) * 100) : 0;

  if (total <= 0) {
    return (
      <div className="h-44 w-full my-4 flex flex-col items-center justify-center text-xs text-muted-foreground">
        <HeartPulse className="h-8 w-8 text-muted-foreground/30 mb-2 animate-float-gentle" />
        <span>No payment obligations active</span>
      </div>
    );
  }

  // Geometry constants for clean SVG ring with zero top-gap artifacts
  const size = 176;
  const center = size / 2;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  // Enforce a minimum visual arc length (3.5%) so tiny non-zero ratios remain crisp rounded arcs
  const minVisualRatio = 0.035;
  const gapRatio = safePaid > 0 && safeRemaining > 0 ? 0.025 : 0;
  const usableRatio = 1 - gapRatio * 2;

  let paidRatio = safePaid / total;
  let remainingRatio = safeRemaining / total;

  if (safePaid > 0 && safeRemaining > 0) {
    if (paidRatio < minVisualRatio) {
      paidRatio = minVisualRatio;
      remainingRatio = 1 - paidRatio;
    } else if (remainingRatio < minVisualRatio) {
      remainingRatio = minVisualRatio;
      paidRatio = 1 - remainingRatio;
    }
  }

  const paidArc = paidRatio * usableRatio * circumference;
  const remainingArc = remainingRatio * usableRatio * circumference;
  const gapLen = gapRatio * circumference;

  const tooltipData =
    hoveredSegment === 'paid'
      ? { label: 'Total Paid', amount: safePaid, color: '#3DBE8B' }
      : hoveredSegment === 'remaining'
        ? { label: 'Remaining Due', amount: safeRemaining, color: '#8E96F0' }
        : null;

  return (
    <div
      className="h-44 w-full my-4 relative flex items-center justify-center select-none"
      onMouseLeave={() => setHoveredSegment(null)}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible -rotate-90"
        role="img"
        aria-label={`Premium payment health: ${truePercent}% settled`}
      >
        {/* Subtle Base Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={14}
          className="text-secondary/50 dark:text-white/[0.05]"
        />

        {/* Paid Segment (Emerald / Teal) */}
        {safePaid > 0 && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#3DBE8B"
            strokeLinecap="round"
            strokeDasharray={`${paidArc} ${circumference}`}
            strokeDashoffset={0}
            initial={motionEnabled ? { strokeDasharray: `0 ${circumference}` } : false}
            animate={{
              strokeDasharray: `${paidArc} ${circumference}`,
              strokeWidth: hoveredSegment === 'paid' ? 18 : 14,
              opacity: hoveredSegment === 'remaining' ? 0.45 : 1,
            }}
            transition={{
              strokeDasharray: { duration: motionEnabled ? 1.2 : 0, ease: EASE_DEFAULT },
              strokeWidth: SPRINGS.snappy,
              opacity: { duration: DURATIONS.fast },
            }}
            style={{
              filter: hoveredSegment === 'paid' ? 'drop-shadow(0 0 8px rgba(61, 190, 139, 0.5))' : undefined,
              cursor: 'pointer',
            }}
            onMouseEnter={() => setHoveredSegment('paid')}
          />
        )}

        {/* Remaining Segment (Indigo) */}
        {safeRemaining > 0 && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#8E96F0"
            strokeLinecap="round"
            strokeDasharray={`${remainingArc} ${circumference}`}
            strokeDashoffset={-(safePaid > 0 ? paidArc + gapLen : 0)}
            initial={motionEnabled ? { strokeDasharray: `0 ${circumference}` } : false}
            animate={{
              strokeDasharray: `${remainingArc} ${circumference}`,
              strokeWidth: hoveredSegment === 'remaining' ? 18 : 14,
              opacity: hoveredSegment === 'paid' ? 0.45 : 1,
            }}
            transition={{
              strokeDasharray: { duration: motionEnabled ? 1.2 : 0, ease: EASE_DEFAULT, delay: motionEnabled ? 0.12 : 0 },
              strokeWidth: SPRINGS.snappy,
              opacity: { duration: DURATIONS.fast },
            }}
            style={{
              filter: hoveredSegment === 'remaining' ? 'drop-shadow(0 0 8px rgba(142, 150, 240, 0.5))' : undefined,
              cursor: 'pointer',
            }}
            onMouseEnter={() => setHoveredSegment('remaining')}
          />
        )}
      </svg>

      {/* Center Readout with CountUp */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-2xl font-bold font-display text-foreground tracking-tight">
          <CountUp value={truePercent} format="percent" duration={1200} />
        </span>
        <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">Settled</span>
      </div>

      {/* Smooth Hover Tooltip */}
      <AnimatePresence>
        {tooltipData && (
          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 6, scale: 0.94 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionEnabled ? { opacity: 0, y: 4, scale: 0.96 } : undefined}
            transition={{ duration: 0.14, ease: EASE_DEFAULT }}
            className="pointer-events-none absolute -bottom-1 z-20 px-3 py-1.5 rounded-xl bg-card/95 backdrop-blur-md border border-border shadow-xl text-xs flex items-center gap-2 whitespace-nowrap"
          >
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: tooltipData.color }} />
            <span className="font-medium text-foreground">
              {tooltipData.label}:{' '}
              <span className="font-semibold font-mono text-foreground">{formatINR(tooltipData.amount)}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
