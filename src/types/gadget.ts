// src/types/gadget.ts
import React from 'react';
import { NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

export interface GadgetProps {
  /** Indica se o gadget deve exibir seus dados simulados internos */
  isDemoMode?: boolean;
  /** Payload normalizado da telemetria contínua (opcional para gadgets baseados em eventos) */
  data?: NormalizedTelemetryData | null;
}

export type GadgetComponent = React.ComponentType<GadgetProps>;