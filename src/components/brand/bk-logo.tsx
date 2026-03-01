
'use client';

import React from 'react';

interface BKLogoProps {
  className?: string;
  size?: number;
}

/**
 * BKLogo - A modern, geometric monogram logo for BeKanjoos.
 * Features:
 * - BK Ligature
 * - Integrated Rupee (₹) symbol
 * - Dynamic upward growth arrow (graph concept)
 * - Deep Royal Blue to Hyper-Saturated Teal gradient
 */
export const BKLogo: React.FC<BKLogoProps> = ({ className, size = 100 }) => {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
      width={size}
      height={size}
    >
      <defs>
        <linearGradient id="bk-gradient-vibrant" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E3A8A" /> {/* Deep Royal Blue */}
          <stop offset="100%" stopColor="#00F2FF" /> {/* Hyper-Saturated Teal */}
        </linearGradient>
      </defs>
      
      <g stroke="url(#bk-gradient-vibrant)" strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Geometric 'B' Framework */}
        <path d="M32 25 H55 C65 25 65 46 55 46 H32 V75 H55 C65 75 65 54 55 54" />
        
        {/* Rupee (₹) Symbol Integration on the upper half of B */}
        <path d="M22 34 H44" strokeWidth="5.5" />
        <path d="M22 42 H44" strokeWidth="5.5" />
        
        {/* 'K' Component Integration with Growth Graph Arrow */}
        {/* The top leg of K is stylized as a stepped growth line leading to an arrow */}
        <path d="M32 50 L48 50 L58 40 L68 40 L85 23" /> 
        
        {/* Sharp, Dynamic Growth Arrowhead */}
        <path d="M72 23 H85 V36" strokeWidth="6.5" />
        
        {/* Lower Leg of K */}
        <path d="M48 50 L85 75" />
      </g>
    </svg>
  );
};
