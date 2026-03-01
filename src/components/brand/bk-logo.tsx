
'use client';

import React from 'react';

interface BKLogoProps {
  className?: string;
  size?: number;
}

/**
 * BKLogo - A modern, geometric monogram logo for BeKanjoos.
 * Features:
 * - BK Ligature with a shared geometric spine.
 * - Integrated Rupee (₹) symbol within the 'B' framework.
 * - Stylized 'K' where the upper leg is a dynamic growth arrow.
 * - Deep Royal Blue to Hyper-Saturated Teal vibrant gradient.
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
      
      <g stroke="url(#bk-gradient-vibrant)" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Main BK Vertical Spine */}
        <path d="M35 20 V80" />
        
        {/* 'B' Curves with integrated Rupee lines */}
        <path d="M35 20 H58 C68 20 68 40 58 40 H35" />
        <path d="M35 40 H58 C68 40 68 60 58 60 H35" />
        
        {/* Rupee symbol horizontal bars (integrated into top of B) */}
        <path d="M25 30 H48" strokeWidth="6" />
        <path d="M25 38 H48" strokeWidth="6" />
        
        {/* 'K' Diagonal Growth Arrow */}
        {/* Lower leg of K */}
        <path d="M50 50 L75 80" />
        
        {/* Upper leg of K stylized as a stepped growth line + Arrow */}
        <path d="M50 50 L65 35 H75 L90 20" />
        
        {/* Sharp Arrowhead */}
        <path d="M78 20 H90 V32" strokeWidth="7" />
      </g>
    </svg>
  );
};
