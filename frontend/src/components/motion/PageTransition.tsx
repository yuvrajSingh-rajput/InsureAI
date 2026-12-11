import React from 'react';
import { AnimatedPage } from '../../lib/motion';

export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <AnimatedPage className={className}>{children}</AnimatedPage>;
