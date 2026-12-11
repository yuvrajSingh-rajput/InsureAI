import React from 'react';
import { CountUp } from '../../lib/motion';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  formatter?: (val: number) => string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 1200,
  formatter,
}) => <CountUp value={value} duration={duration} formatter={formatter} />;
