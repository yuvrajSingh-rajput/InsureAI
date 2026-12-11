import React from 'react';

export const TermPolicyArt: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="url(#termG)" />
    <path
      d="M20 10C14.5 10 10 14.5 10 20H30C30 14.5 25.5 10 20 10Z"
      fill="white"
      fillOpacity="0.95"
    />
    <path
      d="M20 20V27C20 28.5 18.5 30 17 30"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <defs>
      <linearGradient id="termG" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0d9488" />
        <stop offset="1" stopColor="#0f766e" />
      </linearGradient>
    </defs>
  </svg>
);

export const HealthPolicyArt: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="url(#healthG)" />
    <path
      d="M20 12L27 15.5V22C27 26.5 24 30.5 20 32C16 30.5 13 26.5 13 22V15.5L20 12Z"
      fill="white"
      fillOpacity="0.25"
      stroke="white"
      strokeWidth="1.5"
    />
    <path d="M20 18V26M16 22H24" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    <defs>
      <linearGradient id="healthG" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4f46e5" />
        <stop offset="1" stopColor="#3730a3" />
      </linearGradient>
    </defs>
  </svg>
);

export const SavingsPolicyArt: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="url(#savingsG)" />
    <circle cx="20" cy="20" r="10" stroke="white" strokeWidth="2" fill="white" fillOpacity="0.2" />
    <path d="M20 15V25M17 17.5H22C23 17.5 23.5 18 23.5 19C23.5 20 23 20.5 22 20.5H18C17 20.5 16.5 21 16.5 22C16.5 23 17 23.5 18 23.5H23" stroke="white" strokeWidth="1.75" strokeLinecap="round" />
    <defs>
      <linearGradient id="savingsG" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0891b2" />
        <stop offset="1" stopColor="#0e7490" />
      </linearGradient>
    </defs>
  </svg>
);
