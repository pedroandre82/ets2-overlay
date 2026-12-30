// src/components/layout/SlotContainer.tsx

'use client';

import React from 'react';
import { SlotDefinition } from '@/types/layout';
import { slotMapping } from '@/config/slotMapping.config';
import { GADGET_REGISTRY, PlaceholderGadget } from '@/components/gadgets/registry';
import { useTelemetryEvents } from '@/contexts/TelemetryContext';

interface SlotContainerProps {
  slot: SlotDefinition;
}

export const SlotContainer: React.FC<SlotContainerProps> = ({ slot }) => {
  const { isDemoMode } = useTelemetryEvents();
  const gadgetKey = slotMapping[slot.id];
  const GadgetComponent = gadgetKey ? GADGET_REGISTRY[gadgetKey] : null;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${slot.x}px`,
        top: `${slot.y}px`,
        width: `${slot.width}px`,
        height: `${slot.height}px`,
      }}
      className="box-border p-1 pointer-events-auto"
    >
      {GadgetComponent ? (
        <GadgetComponent isDemoMode={isDemoMode} />
      ) : (
        <PlaceholderGadget slotId={slot.id} width={slot.width} height={slot.height} />
      )}
    </div>
  );
};