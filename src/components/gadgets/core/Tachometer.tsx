// src/components/gadgets/core/Tachometer.tsx

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { GadgetProps } from '@/types/gadget';
import { getTruckSpec, TruckGaugeProfile } from '@/config/truckSpecs';
import { useTelemetryData } from '@/contexts/TelemetryContext';
import { NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

// Ratio threshold to identify crawler gears (super-reduced gears)
const CRAWLER_RATIO_THRESHOLD = 17.0;

// Ratio threshold to identify overdrive top gear (< 1.0 ratio)
const OVERDRIVE_RATIO_THRESHOLD = 1.0;

interface TachometerState {
  engineRpm: number;
  gearDashboard: number;
  shifterType: string;
  totalGearsReverse: number;
  totalCrawlerGears: number;
  totalGearsForward: number;
  hasOverdrive: boolean;
}

interface FormattedGear {
  label: string;
  colorClass: string;
}

/**
 * Formats gear number into human-readable dashboard string (e.g., 'N', 'R1', 'C1', 'OD', '12').
 * @param gear - The gear number from telemetry data.
 * @param shifterType - The type of shifter (e.g., 'automatic', 'manual').
 * @param totalGearsReverse - Total number of reverse gears available.
 * @param totalCrawlerGears - Total number of crawler gears available.
 * @param totalGearsForward - Total number of forward gears available.
 * @param hasOverdrive - Indicates if the truck has an overdrive gear.
 * @return Formatted gear string for display on the dashboard.
 */
const formatGearDisplay = (
  gear: number, 
  shifterType: string, 
  totalGearsReverse: number, 
  totalCrawlerGears: number,
  totalGearsForward: number, 
  hasOverdrive: boolean
): FormattedGear => {
  if (gear === 0) return { 
    label: 'N', 
    colorClass: 'text-slate-400 drop-shadow-[0_0_1px_rgba(148,163,184,0.3)]'
  };
  
  if (gear < 0) return {
    label: `R${totalGearsReverse > 1 ? Math.abs(gear) : ''}`,
    colorClass: 'text-white drop-shadow-[0_0_1px_rgba(255,255,255,0.6)] animate-pulse',
  };


  if (gear > 0 && gear <= totalCrawlerGears) return {
    label: `C${gear}`,
    colorClass: 'text-amber-400 drop-shadow-[0_0_1px_rgba(251,191,36,0.5)] font-black',
  };

  if (gear === totalGearsForward && hasOverdrive) return {
    label: 'OD',
    colorClass: 'text-purple-400 drop-shadow-[0_0_1px_rgba(192,132,252,0.6)] font-black',
  };

  const isAutomatic = shifterType === 'automatic';

  return {
    label: `${isAutomatic ? 'A' : 'M'}${gear - totalCrawlerGears}`,
    colorClass: isAutomatic
      ? 'text-cyan-400 drop-shadow-[0_0_1px_rgba(34,211,238,0.5)] font-black'
      : 'text-emerald-400 drop-shadow-[0_0_1px_rgba(52,211,153,0.5)] font-black',
  };
};

export const Tachometer: React.FC<GadgetProps> = ({ isDemoMode = false }) => {
  // Demo mode state simulation
  const [demoState, setDemoState] = useState<TachometerState>({
    engineRpm: 1200,
    gearDashboard: 3,
    shifterType: 'automatic',
    totalGearsReverse: 4,
    totalCrawlerGears: 1,
    totalGearsForward: 4,
    hasOverdrive: true
  });

  // DEMO MODE Animation
  useEffect(() => {
    if (!isDemoMode) return;

    const interval = setInterval(() => {
      setDemoState((prev) => {
        let nextRpm = prev.engineRpm + 100;
        let nextGear = prev.gearDashboard;

        if (nextRpm >= 2900) {
          nextRpm = 200;
          nextGear = prev.gearDashboard >= 4 ? -2 : (prev.gearDashboard + 1);
        }

        return {
          ...prev,
          engineRpm: nextRpm,
          gearDashboard: nextGear,
        };
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isDemoMode]);

  // -- REAL TELEMETRY DATA --
  const { data } = useTelemetryData();
  const telemetryData = data as NormalizedTelemetryData | undefined;
  const truck = telemetryData?.truck;

  const crawlerCount = useMemo(() => {
    const ratios = truck?.gearRatiosForward ?? [];
    if (ratios.length === 0) return 0;
    let count = 0;
    for (const ratio of ratios) {
      if (ratio > CRAWLER_RATIO_THRESHOLD) {
        count++;
      } else {
        break;
      }
    }
    return count;
  }, [truck?.gearRatiosForward]);

  const hasOverdrive = useMemo(() => {
    const ratios = truck?.gearRatiosForward ?? [];
    if (ratios.length === 0) return false;
    const lastRatio = ratios[ratios.length - 1];
    return lastRatio < OVERDRIVE_RATIO_THRESHOLD;
  }, [truck?.gearRatiosForward]);

  const currentData: TachometerState = isDemoMode
    ? demoState
    : {
      engineRpm: Math.round(truck?.engineRpm ?? 0),
      gearDashboard: truck?.gearDashboard ?? 0,
      shifterType: truck?.shifterType ?? 'automatic',
      totalGearsReverse: truck?.gearsReverse ?? 1,
      totalCrawlerGears: crawlerCount,
      totalGearsForward: truck?.gears ?? 4,
      hasOverdrive: hasOverdrive,
    }

  // Get specs profile for active truck
  const spec: TruckGaugeProfile = getTruckSpec(truck?.id, truck?.brandId);

  // Calculate maxGaugeRpm (rounds up to the next 500 step)
  const rawEngineRpmMax = truck?.engineRpmMax || 2500;
  const maxGaugeRpm = (Math.floor(rawEngineRpmMax / 500) + 1) * 500; // Round up to nearest 500 RPM for gauge scale

  // SVG Geometry constants 
  const cx = 100; const cy = 100; const radius = 90; 
  const startAngle = -120; // 0 RPM angle 
  const totalSpan = 240; // Sweep angle span
  const gaugeWidth = 16; // Width of the gauge arc

  // Non-linear rpmToAngle conversion
  const upperZoneStart = maxGaugeRpm - 500;
  const degreesPerInterval = totalSpan / ((maxGaugeRpm - 1000) / 100 + 4) // 2 steps at the beggining + Main zone steps + 2 steps at the end

  /**
   * Converts RPM value to SVG angle degrees
   * @param rpm - The RPM value to convert.
   * @returns The corresponding angle in degrees for the SVG gauge.
   */
  const rpmToAngle = (rpm: number) => {
    const clampedRpm = Math.min(maxGaugeRpm, Math.max(0, rpm));

    // 0-500rpm zone; 250rpm steps
    if (clampedRpm <= 500) {
      return startAngle + (clampedRpm / 250) * degreesPerInterval;
    }

    // Main zone; 1000-UpperZoneStart; 100rpm steps
    if (clampedRpm <= upperZoneStart) {
      return startAngle + (2 + (clampedRpm - 500) / 100) * degreesPerInterval;
    }

    // Upper zone; UpperZoneStart-MaxGaugeRpm; 250rpm steps
    return startAngle + (2 + ((upperZoneStart - 500) / 100) + (clampedRpm - upperZoneStart) / 250) * degreesPerInterval;
  };

  /**
   * SVG arc path generator helper.
   */
  const describeArc = (startDeg: number, endDeg: number, arcRadius: number) => {
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;

    const startX = cx + arcRadius * Math.sin(startRad);
    const startY = cy - arcRadius * Math.cos(startRad);
    const endX = cx + arcRadius * Math.sin(endRad);
    const endY = cy - arcRadius * Math.cos(endRad);

    const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${startX} ${startY} A ${arcRadius} ${arcRadius} 0 ${largeArcFlag} 1 ${endX} ${endY}`;
  };

  const needleAngle = rpmToAngle(currentData.engineRpm);
  const isInRedline = currentData.engineRpm >= spec.redlineMin;

  // Generate ticks every 100 RPM (major ticks every 500 RPM)
  interface Tick {
    rpm: number;
    isMajor: boolean;
  }

  const ticks: Tick[] = [];

  // Zone 1: 0-500 RPM (2 ticks)
  for (let rpm = 0; rpm < 500; rpm += 250) {
    ticks.push({ rpm, isMajor: rpm % 500 === 0 });
  }

  // Zone 2: 500-UpperZoneStart (100 RPM steps)
  for (let rpm = 500; rpm < upperZoneStart; rpm += 100) {
    ticks.push({ rpm, isMajor: rpm % 500 === 0 });
  }

  // Zone 3: UpperZoneStart-MaxGaugeRpm (250 RPM steps)
  for (let rpm = upperZoneStart; rpm <= maxGaugeRpm; rpm += 250) {
    ticks.push({ rpm, isMajor: rpm % 500 === 0 });
  }

  const gearFormatted = formatGearDisplay(
    currentData.gearDashboard,
    currentData.shifterType,
    currentData.totalGearsReverse,
    currentData.totalCrawlerGears,
    currentData.totalGearsForward,
    currentData.hasOverdrive
  );

  return (
    <div className="w-full h-full bg-slate-900/80 border border-slate-700/60 rounded p-1 flex flex-col justify-between select-none relative overflow-hidden backdrop-blur-sm font-mono">
      {/* DEMO Mode Badge */}
      {isDemoMode && (
        <span className="absolute top-1 right-1 text-[7px] font-bold bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30 z-10">
          DEMO
        </span>
      )}

      {/* Main Tachometer SVG Gauge */}
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 200 155" className="w-full h-full overflow-visible">
          {/* 1. Track Base Arc */}
          <path
            d={describeArc(startAngle, startAngle + totalSpan, radius)}
            fill="none"
            stroke="#1e293b"
            strokeWidth={gaugeWidth}
            strokeLinecap="butt"
          />

          {/* 2. Optional Green Economic Zone */}
          {spec.greenZone && (
            <path
              d={describeArc(
                rpmToAngle(spec.greenZone.min),
                rpmToAngle(spec.greenZone.max),
                radius
              )}
              fill="none"
              stroke="#10b981"
              strokeWidth={gaugeWidth - 4}
              strokeOpacity="0.9"
            />
          )}

          {/* 3. Optional Blue Engine Brake Zone */}
          {spec.blueZone && (
            <path
              d={describeArc(
                rpmToAngle(spec.blueZone.min),
                rpmToAngle(spec.blueZone.max),
                radius
              )}
              fill="none"
              stroke="#06b6d4"
              strokeWidth={gaugeWidth - 4}
              strokeOpacity="0.9"
            />
          )}

          {/* 4. Mandatory Redline Zone */}
          <path
            d={describeArc(
              rpmToAngle(spec.redlineMin),
              startAngle + totalSpan,
              radius
            )}
            fill="none"
            stroke="#ef4444"
            strokeWidth={gaugeWidth - 4}
            strokeOpacity="0.9"
          />

          {/* 5. Gauge Ticks & Printed Numbers (500 to 2500 RPM) */}
          {ticks.map((val) => {
            const ang = rpmToAngle(val.rpm);
            const rad = (ang * Math.PI) / 180;
            const isMajor = val.isMajor;

            const innerR = isMajor ? radius - gaugeWidth / 1.5 : radius - gaugeWidth / 2;
            const outerR = radius - 2;
            const labelR = radius - gaugeWidth * 1.9;

            const x1 = cx + innerR * Math.sin(rad);
            const y1 = cy - innerR * Math.cos(rad);
            const x2 = cx + outerR * Math.sin(rad);
            const y2 = cy - outerR * Math.cos(rad);

            const lx = cx + labelR * Math.sin(rad);
            const ly = cy - labelR * Math.cos(rad);

            // Only print numbers within [rpmMinLabel, rpmMaxLabel]
            const shouldPrintLabel = isMajor && val.rpm >= 500 && val.rpm <= maxGaugeRpm - 500;

            return (
              <g key={val.rpm}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isMajor ? '#94a3b8' : '#475569'}
                  strokeWidth={isMajor ? '3' : '2'}
                />
                {shouldPrintLabel && (
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    className="fill-slate-500 text-[17px] font-bold font-mono"
                  >
                    {val.rpm / 100}
                  </text>
                )}
              </g>
            );
          })}

          {/* Subtitle Label under Needle Origin */}
          <text
            x={cx}
            y={cy + 30}
            textAnchor="middle"
            className="fill-slate-500 text-[14px] font-bold tracking-widest"
          >
            <tspan x={cx} fontSize={"15px"}>RPM</tspan>
            <tspan x={cx} dy="1.4em">x100</tspan>
          </text>

          {/* 6. Rotating Needle (Triangular tapered shape) */}
          <g
            style={{
              transform: `rotate(${needleAngle}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'transform 0.08s ease-out',
            }}
          >
            <polygon
              points={`${cx - 2.5},${cy + 5} ${cx + 2.5},${cy + 5} ${cx},${cy - (radius - 5)}`}
              fill={isInRedline ? '#ef4444' : '#00e5ff'}
            />
          </g>

          {/* Central Pivot Pin */}
          <circle cx={cx} cy={cy} r="6" className="fill-slate-900 stroke-slate-600" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="2" className="fill-cyan-400" />
        </svg>

      </div>

      {/* Gear Display */}
      <div className="flex justify-center items-center mt-0 pb-1">
        <span className={`text-xl font-black tracking-wider font-mono ${gearFormatted.colorClass}`}>
          {gearFormatted.label}
        </span>
      </div>
    </div>    
  );
};