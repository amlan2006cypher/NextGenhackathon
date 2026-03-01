
'use client';

import React from 'react';

/**
 * BKLogo - A stylized SVG representation of the BeKanjoos logo.
 * Features the 'BK' letters with an integrated rupee symbol and upward arrow.
 */
export const BKLogo: React.FC<{ className?: string; size?: number; showTagline?: boolean }> = ({ 
  className = "", 
  size = 40,
  showTagline = false 
}) => {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-sm"
      >
        {/* Stylized B part */}
        <path
          d="M30 20H50C60 20 65 25 65 32.5C65 40 60 45 50 45H30V20Z"
          stroke="hsl(var(--primary))"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M30 45H55C65 45 70 50 70 60C70 70 65 75 55 75H30V45Z"
          stroke="hsl(var(--primary))"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Rupee Symbol Integrated inside B */}
        <path
          d="M38 35H48M38 40H48M43 32V45C43 45 43 50 38 52"
          stroke="hsl(var(--primary))"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Stylized K part with Arrow */}
        <path
          d="M55 45L75 25"
          stroke="hsl(var(--primary))"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Arrow Head */}
        <path
          d="M68 25H75V32"
          stroke="hsl(var(--primary))"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M55 45L75 75"
          stroke="hsl(var(--accent))"
          strokeWidth="6"
          strokeLinecap="round"
        />
        
        {/* Bottom curve of K transition */}
        <path
          d="M30 75V20"
          stroke="hsl(var(--primary))"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      
      <div className="mt-1 flex flex-col items-center">
        <span className="text-lg font-black tracking-tighter leading-none">
          <span className="text-primary">Be</span>
          <span className="text-accent">Kanjoos</span>
        </span>
        {showTagline && (
          <>
            <div className="w-full h-[1px] bg-slate-300 mt-1" />
            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
              Track smart. Spend sharp.
            </span>
          </>
        )}
      </div>
    </div>
  );
};
