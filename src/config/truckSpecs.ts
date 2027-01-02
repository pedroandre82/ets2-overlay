// src/config/truckSpecs.ts

export interface RpmZone {
  min: number;
  max: number;
}

export interface TruckGaugeProfile {
  // RPM Counter Configuration
  greenZone?: RpmZone;          // Green zone range (e.g., 1000-1500 RPM)
  blueZone?: RpmZone;           // Blue zone range (e.g., 1500-1700 RPM)
  redlineMin: number;        // Início da zona vermelha/redline (ex: 2100 RPM)
}

export const TRUCK_SPECS: Record<string, TruckGaugeProfile> = {
  // Volvo (ex: FH, FH16)
  'vehicle.volvo.fh_2024': {
    greenZone: { min: 900, max: 1700 },
    redlineMin: 2500,
  },
  'volvo': {
    greenZone: { min: 1000, max: 1500 },
    redlineMin: 2100,
  },
  // Scania (ex: R, S)
  'scania': {
    blueZone: { min: 2000, max: 2200 },
    redlineMin: 2400,
  },
  // Fallback genérico para caminhões não cadastrados
  'default': {
    greenZone: { min: 1000, max: 1500 },
    redlineMin: 2500,
  },
};

/**
 * Retrieves the truck profile spec by checking specific ID first,
 * falling back to brand ID, and finally defaulting to generic spec.
 */
export function getTruckSpec(truckId?: string, truckBrandId?: string): TruckGaugeProfile {
  if (truckId && TRUCK_SPECS[truckId]) {
    return TRUCK_SPECS[truckId];
  }
  if (truckBrandId && TRUCK_SPECS[truckBrandId.toLowerCase()]) {
    return TRUCK_SPECS[truckBrandId.toLowerCase()];
  }
  return TRUCK_SPECS['default'];
}
