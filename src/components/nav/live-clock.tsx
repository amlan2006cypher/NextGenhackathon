'use client';

import { useState, useEffect } from 'react';

/**
 * A real-time clock component that displays the system time.
 * Uses useEffect to avoid hydration mismatches.
 */
export function LiveClock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => {
      setTime(new Date().toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: true 
      }));
    };

    const timer = setInterval(updateClock, 1000);
    updateClock(); // Initial call

    return () => clearInterval(timer);
  }, []);

  if (!time) {
    return <div className="w-20 h-3 bg-muted/50 animate-pulse rounded-full" />;
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1 bg-muted/30 rounded-full border border-border/50">
      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      <span className="text-[10px] font-mono font-bold tracking-tighter text-muted-foreground uppercase">
        {time}
      </span>
    </div>
  );
}
