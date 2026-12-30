// src/components/layout/OverlayEngine.tsx

'use client';

import React from 'react';
import { LayoutConfig } from '@/types/layout';
import { SlotContainer } from '@/components/layout/SlotContainer';
import { useTelemetryEvents } from '@/contexts/TelemetryContext';

interface OverlayEngineProps {
  layout: LayoutConfig;
}

export const OverlayEngine: React.FC<OverlayEngineProps> = ({ layout }) => {
  const { isDemoMode } = useTelemetryEvents();

  return (
    <div
      style={{
        width: `${layout.width}px`,
        height: `${layout.height}px`,
      }}
      className="relative overflow-hidden bg-slate-950 text-white select-none font-sans"
    >
      {/* Game Viewport */}
      <div
        style={{
          position: 'absolute',
          left: `${layout.gameViewport.x}px`,
          top: `${layout.gameViewport.y}px`,
          width: `${layout.gameViewport.width}px`,
          height: `${layout.gameViewport.height}px`,
        }}
        className="pointer-events-none flex items-center justify-center border border-dashed border-emerald-500/20"
      >
        <span className="text-emerald-500/30 text-xs font-mono tracking-widest uppercase">
          Game Viewport ({layout.gameViewport.width}x{layout.gameViewport.height})
          {isDemoMode && ' (DEMO MODE ON)'}
        </span>
      </div>

      {/* Dynamically Positioned Slots */}
      {layout.slots.map((slot) => (
        <SlotContainer key={slot.id} slot={slot} />
      ))}
    </div>
  );
};