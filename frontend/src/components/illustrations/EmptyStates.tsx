import React from 'react';

export const EmptyPoliciesIllustration: React.FC<{ className?: string }> = ({ className = 'w-48 h-40' }) => (
  <svg className={className} viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="shieldGrad" x1="60" y1="20" x2="140" y2="140" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0d9488" />
        <stop offset="1" stopColor="#4338ca" />
      </linearGradient>
      <linearGradient id="orbGrad" x1="0" y1="0" x2="200" y2="160" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06b6d4" stopOpacity="0.2" />
        <stop offset="1" stopColor="#6366f1" stopOpacity="0.05" />
      </linearGradient>
    </defs>
    <circle cx="100" cy="80" r="70" fill="url(#orbGrad)" />
    <path
      d="M100 30L135 48V82C135 106 120 128 100 135C80 128 65 106 65 82V48L100 30Z"
      fill="url(#shieldGrad)"
      fillOpacity="0.15"
      stroke="url(#shieldGrad)"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M88 82L96 90L114 72"
      stroke="#0d9488"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="50" cy="50" r="4" fill="#0d9488" fillOpacity="0.4" />
    <circle cx="155" cy="65" r="5" fill="#6366f1" fillOpacity="0.4" />
    <circle cx="145" cy="115" r="3" fill="#06b6d4" fillOpacity="0.5" />
    <circle cx="45" cy="110" r="4" fill="#14b8a6" fillOpacity="0.3" />
  </svg>
);

export const EmptyPaymentsIllustration: React.FC<{ className?: string }> = ({ className = 'w-48 h-40' }) => (
  <svg className={className} viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cardGrad" x1="40" y1="40" x2="160" y2="120" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0d9488" />
        <stop offset="1" stopColor="#4f46e5" />
      </linearGradient>
    </defs>
    <rect x="45" y="45" width="110" height="70" rx="12" fill="url(#cardGrad)" fillOpacity="0.12" stroke="url(#cardGrad)" strokeWidth="2" />
    <line x1="45" y1="65" x2="155" y2="65" stroke="url(#cardGrad)" strokeWidth="2" strokeOpacity="0.4" />
    <rect x="60" y="85" width="30" height="8" rx="2" fill="#0d9488" fillOpacity="0.3" />
    <rect x="120" y="85" width="20" height="8" rx="2" fill="#6366f1" fillOpacity="0.3" />
    <circle cx="100" cy="115" r="14" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
    <path d="M95 115L99 119L106 111" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const EmptySearchIllustration: React.FC<{ className?: string }> = ({ className = 'w-48 h-40' }) => (
  <svg className={className} viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="95" cy="75" r="38" stroke="#0d9488" strokeWidth="2.5" strokeDasharray="4 4" />
    <circle cx="95" cy="75" r="26" fill="#0d9488" fillOpacity="0.08" stroke="#6366f1" strokeWidth="2" />
    <line x1="116" y1="96" x2="145" y2="125" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" />
    <circle cx="95" cy="75" r="4" fill="#4338ca" />
  </svg>
);
