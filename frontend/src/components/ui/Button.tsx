import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { SPRINGS, useMotionEnabled } from '../../lib/motion';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  shine?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-sm hover:shadow-glow-teal border border-transparent',
  secondary:
    'bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border shadow-xs',
  outline:
    'bg-card hover:bg-accent text-foreground border border-border hover:border-primary/40 shadow-xs',
  ghost: 'bg-transparent hover:bg-accent/70 text-foreground border border-transparent',
  danger:
    'bg-rose-600 hover:bg-rose-500 text-white shadow-sm hover:shadow-[0_0_20px_-4px_rgba(244,63,94,0.45)] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-xs rounded-xl gap-2',
  lg: 'px-5 py-3 text-sm rounded-xl gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  shine = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const motionEnabled = useMotionEnabled();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      whileHover={!isDisabled && motionEnabled ? { y: -1.5 } : undefined}
      whileTap={!isDisabled && motionEnabled ? { scale: 0.97 } : undefined}
      transition={SPRINGS.snappy}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        variantClasses[variant]
      } ${sizeClasses[size]} ${shine && motionEnabled && !isDisabled ? 'btn-shine' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
      {children}
    </motion.button>
  );
};
