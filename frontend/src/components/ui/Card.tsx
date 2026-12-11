import React from 'react';
import { AnimatedCard } from '../../lib/motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  spotlight?: boolean;
  gradientBorder?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = true,
  spotlight = false,
  gradientBorder = false,
  onClick,
}) => {
  const baseClass = `rounded-2xl border border-border/80 bg-card/85 backdrop-blur-md shadow-card transition-all duration-200 ${
    hover ? 'hover:shadow-card-hover hover:border-teal-500/35 dark:hover:border-teal-400/35' : ''
  } ${gradientBorder ? 'gradient-border' : ''} ${className}`;

  if (!hover && !spotlight) {
    return (
      <div onClick={onClick} className={baseClass}>
        {children}
      </div>
    );
  }

  return (
    <AnimatedCard spotlight={spotlight} liftY={hover ? -3 : 0} onClick={onClick} className={baseClass}>
      {children}
    </AnimatedCard>
  );
};
