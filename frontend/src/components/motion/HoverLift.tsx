import React from 'react';
import { AnimatedCard } from '../../lib/motion';

export const HoverLift: React.FC<{
  children: React.ReactNode;
  y?: number;
  className?: string;
  spotlight?: boolean;
  onClick?: () => void;
}> = ({ children, y = -4, className = '', spotlight = false, onClick }) => (
  <AnimatedCard liftY={y} className={className} spotlight={spotlight} onClick={onClick}>
    {children}
  </AnimatedCard>
);
