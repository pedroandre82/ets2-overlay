// src/components/gadgets/core/SpeedAlert.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { GadgetProps } from '@/types/gadget';
import { useTelemetryEvents } from '@/contexts/TelemetryContext';

export const SpeedAlert: React.FC<GadgetProps> = ({ isDemoMode = false }) => {
  const { onEvent, getSnapshot } = useTelemetryEvents();

  // Initial speed limit value from telemetry snapshot (converted to km/h)
  const initialData = getSnapshot();
  const [displayedLimit, setDisplayedLimit] = useState<number>(initialData?.navigation.speedLimit ? Math.round(initialData.navigation.speedLimit * 3.6) : 0);
  const [animPhase, setAnimPhase] = useState<'idle' | 'exit' | 'enter'>('idle');

  // Animate speed limit change with a bounce effect
  const animateLimitChange = (newLimit: number) => {
    // 1. Fase de Encolhimento (Shrink / Exit)
    setAnimPhase('exit');

    // Change the displayed limit after the shrink animation (150ms)
    setTimeout(() => {
      setDisplayedLimit(newLimit);
      setAnimPhase('enter');

      // Stabilize the animation phase back to idle after the enter animation (350ms)
      setTimeout(() => {
        setAnimPhase('idle');
      }, 350);
    }, 150);
  };

  // DEMO MODE: Simulate speed limit changes every 4 seconds
  useEffect(() => {
    if (!isDemoMode) return;

    const interval = setInterval(() => {
      setDisplayedLimit((prev) => {
        const nextValue = prev === 80 ? 60 : prev === 60 ? 110 : 80;
        animateLimitChange(nextValue);
        return nextValue;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;

    const unsubscribe = onEvent('SPEED_LIMIT_CHANGED', (payload: { speedLimit: number }) => {
      const newLimitKmh = Math.round((payload?.speedLimit ?? 0) * 3.6);

      animateLimitChange(newLimitKmh);
    });

    return () => unsubscribe();
  }, [isDemoMode, onEvent]);

  // Determine animation classes based on the current animation phase
  let animClasses = 'scale-100 opacity-100 shadow-black/50 border-red-600';

  if (animPhase === 'exit') {
    // Shrink and fade out with a red border before changing the limit
    animClasses = 'scale-0 opacity-0 border-red-600 transition-all duration-150 ease-in';
  } else if (animPhase === 'enter') {
    // Pop/Bounce effect when the new limit is displayed
    animClasses = 'scale-110 opacity-100 border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.95)] transition-all duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)]';
  } else if (animPhase === 'idle' && displayedLimit > 0) {
    // Default state for the speed limit display
    animClasses = 'scale-100 opacity-100 shadow-black/50 border-red-600 transition-all duration-200 ease-out';
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative select-none">
      {/* Badge DEMO */}
      {isDemoMode && (
        <span className="absolute top-1 right-1 text-[8px] font-mono bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30">
          DEMO
        </span>
      )}

      {/* Speed Limit Display */}
      <div
        className={`w-28 h-28 rounded-full bg-white border-[7px] flex flex-col items-center justify-center shadow-lg transform origin-center ${animClasses}`}
      >
        {/* Limit Value */}
        <span className="text-4xl font-black text-slate-900 tracking-tighter leading-none font-sans">
          {displayedLimit > 0 ? displayedLimit.toFixed(0) : '--'}
        </span>

        {/* Unit */}
        <span className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase mt-0.5 font-sans">
          km/h
        </span>
      </div>
    </div>
  );
};
