import React from 'react';
import { motion } from 'framer-motion';
import { SPRINGS, useMotionEnabled } from '../../lib/motion';

export interface TabOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
}

interface TabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (val: T) => void;
  layoutId?: string;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  layoutId = 'sharedTabIndicator',
  variant = 'pill',
  className = '',
}: TabsProps<T>) {
  const motionEnabled = useMotionEnabled();

  if (variant === 'underline') {
    return (
      <div className={`flex items-center gap-1 border-b border-border ${className}`} role="tablist">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={`relative px-4 py-2.5 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt.icon}
              <span>{opt.label}</span>
              {active && (
                <motion.div
                  layoutId={layoutId}
                  transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-xl bg-secondary/70 border border-border/80 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
                className="absolute inset-0 rounded-lg bg-card border border-border/80 shadow-xs"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
