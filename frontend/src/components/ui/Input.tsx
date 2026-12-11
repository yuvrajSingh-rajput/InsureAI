import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DURATIONS, EASE_DEFAULT, useMotionEnabled } from '../../lib/motion';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, rightElement, id, className = '', placeholder, value, defaultValue, ...props }, ref) => {
    const motionEnabled = useMotionEnabled();
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const hasValue =
      (value !== undefined && String(value).length > 0) ||
      (defaultValue !== undefined && String(defaultValue).length > 0);

    return (
      <div className="space-y-1.5 w-full">
        <motion.div
          animate={
            error && motionEnabled
              ? { x: [0, -5, 5, -3, 3, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.35 }}
          className="relative group"
        >
          {icon && (
            <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors z-10">
              {icon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            value={value}
            defaultValue={defaultValue}
            placeholder={label ? ' ' : placeholder}
            aria-invalid={Boolean(error)}
            className={`peer w-full ${icon ? 'pl-10' : 'pl-3.5'} ${rightElement ? 'pr-10' : 'pr-3.5'} ${
              label ? 'pt-5 pb-1.5' : 'py-2.5'
            } rounded-xl border bg-background/80 text-sm text-foreground transition-all duration-150 focus:outline-none focus:ring-2 ${
              error
                ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                : 'border-border focus:border-teal-500 focus:ring-teal-500/25'
            } ${className}`}
            {...props}
          />

          {label && (
            <label
              htmlFor={inputId}
              className={`pointer-events-none absolute ${
                icon ? 'left-10' : 'left-3.5'
              } transition-all duration-150 ${
                hasValue
                  ? 'top-1.5 text-[10px] font-semibold text-primary'
                  : 'top-1.5 text-[10px] font-semibold text-muted-foreground peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-medium peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:text-primary'
              }`}
            >
              {label}
            </label>
          )}

          {rightElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">{rightElement}</div>
          )}
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={motionEnabled ? { opacity: 0, y: -4 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={motionEnabled ? { opacity: 0, y: -4 } : undefined}
              transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
              role="alert"
              className="text-xs font-medium text-rose-500 dark:text-rose-400 pl-1"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);
Input.displayName = 'Input';
