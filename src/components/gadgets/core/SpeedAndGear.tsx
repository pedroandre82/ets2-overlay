'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { GadgetProps } from '@/types/gadget';
import { NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

// Limiar configurável para identificar marchas super-reduzidas (crawlers)
const CRAWLER_RATIO_THRESHOLD = 17.0;

interface SpeedAndGearData {
  speedKmh: number;
  speedLimitKmh: number;
  gearDashboard: number;
  shifterType: string;
  totalGearsReverse: number;
  gearRatiosForward: number[];
}

export const SpeedAndGear: React.FC<GadgetProps> = ({ isDemoMode = false, data }) => {
  // Estado para simulação no Modo DEMO
  const [demoState, setDemoState] = useState<SpeedAndGearData>({
    speedKmh: 78,
    speedLimitKmh: 80,
    gearDashboard: 10,
    shifterType: 'automatic',
    totalGearsReverse: 2,
    gearRatiosForward: [
      20.809999465942383, 16.15999984741211, 12.569999694824219, 9.760000228881836,
      7.559999942779541, 5.869999885559082, 4.550000190734863, 3.5299999713897705,
      2.7699999809265137, 2.1500000953674316, 1.659999966621399, 1.2899999618530273,
      1, 0.7799999713897705,
    ],
  });

  useEffect(() => {
    if (!isDemoMode) return;

    const interval = setInterval(() => {
      setDemoState((prev) => {
        const nextGear = prev.gearDashboard >= 4 ? -1 : prev.gearDashboard + 1;
        const nextSpeed = prev.speedKmh >= 92 ? 40 : prev.speedKmh + 6;
        return {
          ...prev,
          gearDashboard: nextGear,
          speedKmh: nextSpeed,
        };
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [isDemoMode]);

  const telemetryData = data as NormalizedTelemetryData | undefined;
  const truck = telemetryData?.truck;
  const navigation = telemetryData?.navigation;

  // 1. Coleta e conversão pura dos dados
  const currentData: SpeedAndGearData = isDemoMode
    ? demoState
    : {
        speedKmh: Math.round(Math.abs((truck?.speed ?? 0) * 3.6)),
        speedLimitKmh: Math.round((navigation?.speedLimit ?? 0) * 3.6),
        gearDashboard: truck?.gearDashboard ?? 0,
        shifterType: truck?.shifterType ?? 'automatic',
        totalGearsReverse: truck?.gearsReverse ?? 0,
        gearRatiosForward: truck?.gearRatiosForward ?? [],
      };

  // Avalia se está acima do limite da via
  const isSpeeding =
    currentData.speedLimitKmh > 0 && currentData.speedKmh > currentData.speedLimitKmh;

  // Interpolação gradual da cor do texto da velocidade (Branco -> Vermelho nos 5 km/h iniciais de excesso)
  const excessSpeed = isSpeeding ? currentData.speedKmh - currentData.speedLimitKmh : 0;
  const overspeedRatio = Math.min(excessSpeed / 5, 1);
  const redG = Math.round(255 - overspeedRatio * (255 - 68));
  const redB = Math.round(255 - overspeedRatio * (255 - 68));
  const speedTextColor = isSpeeding ? `rgb(255, ${redG}, ${redB})` : '#f1f5f9';

  // 2. Cálculo otimizado de marchas reduzidas (Crawlers)
  const crawlerCount = useMemo(() => {
    const ratios = currentData.gearRatiosForward;
    if (!ratios || ratios.length === 0) return 0;
    let count = 0;
    for (const ratio of ratios) {
      if (ratio > CRAWLER_RATIO_THRESHOLD) {
        count++;
      } else {
        break;
      }
    }
    return count;
  }, [truck?.id, currentData.gearRatiosForward]);

  // 3. Formatação da marcha sem prefixo para reduzidas e direto do gearDashboard
  const formatGearDisplay = (
    gear: number,
    shifterType: string,
    totalReverse: number,
    crawlers: number
  ) => {
    if (gear === 0) {
      return {
        label: 'N',
        colorClass: 'text-slate-400 border-slate-700/60 bg-slate-950/40',
      };
    }

    // Marchas Ré
    if (gear < 0) {
      const revNum = Math.abs(gear);
      const label = totalReverse > 1 ? `R${revNum}` : 'R';
      return {
        label,
        colorClass: 'text-white border-white/60 bg-white/10 font-black animate-pulse',
      };
    }

    // Marchas reduzidas (Crawlers) -> Sem prefixo A ou M
    if (gear <= crawlers) {
      const label = `C${gear}`;
      return {
        label,
        colorClass: 'text-amber-400 border-amber-500/40 bg-amber-500/10 font-black',
      };
    }

    // Marchas convencionais -> Com prefixo A (Automático) ou M (Manual)
    const isAuto = shifterType === 'automatic';
    const prefix = isAuto ? 'A' : 'M';
    const displayGear = gear - crawlers;

    return {
      label: `${prefix}${displayGear}`,
      colorClass: isAuto
        ? 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10 font-black'
        : 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10 font-black',
    };
  };

  const gearInfo = formatGearDisplay(
    currentData.gearDashboard,
    currentData.shifterType,
    currentData.totalGearsReverse,
    crawlerCount
  );

  return (
    <div className="w-full h-full bg-slate-900/80 border border-slate-700/60 rounded p-1.5 flex flex-col justify-between select-none relative overflow-hidden backdrop-blur-sm font-mono">
      {/* Badge DEMO */}
      {isDemoMode && (
        <span className="absolute top-1 right-1 text-[7px] font-bold bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30 z-10">
          DEMO
        </span>
      )}

      {/* Seção Superior: Velocidade Atual (Seu Layout Original) */}
      <div className="flex-1 flex flex-col items-center justify-center pt-0.5">
        <div className="flex items-center gap-1">
          <span className="text-[7px] font-bold tracking-wider text-slate-400 uppercase">SPEED</span>
          {isSpeeding && (
            <span className="text-[7px] font-bold bg-red-500/20 text-red-400 px-1 rounded border border-red-500/40 animate-pulse">
              TOO FAST
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-0.5 leading-none mt-1">
          <span
            className="text-5xl font-black tracking-tight transition-colors duration-200"
            style={{ color: speedTextColor }}
          >
            {Math.abs(currentData.speedKmh)}
          </span>
          <span className={`text-[9px] font-bold uppercase ${isSpeeding ? 'text-red-400' : 'text-slate-400'}`}>
            km/h
          </span>
        </div>
      </div>

      {/* Divisor Visual Suave */}
      <div className="w-full h-px bg-slate-800/80 my-0.5" />

      {/* Seção Inferior: Marcha Atual (Seu Card Original) */}
      <div className="flex flex-col items-center justify-center pb-0.5 shrink-0">
        <span className="text-[7px] font-bold tracking-wider text-slate-400 uppercase mb-0.5">GEAR</span>
        <div
          className={`w-14 h-7 rounded flex items-center justify-center border transition-all duration-200 ${gearInfo.colorClass}`}
        >
          <span className="text-base tracking-wider font-extrabold">{gearInfo.label}</span>
        </div>
      </div>
    </div>
  );
};
