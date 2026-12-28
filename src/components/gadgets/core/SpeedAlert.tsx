// src/components/gadgets/core/SpeedAlert.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { GadgetProps } from '@/types/gadget';
import { useTelemetry } from '@/contexts/TelemetryContext';
import { NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

export const SpeedAlert: React.FC<GadgetProps> = ({ isDemoMode = false, data }) => {
  const { onEvent } = useTelemetry();

  const telemetryData = data as NormalizedTelemetryData | undefined;
  const initialLimitKmh = telemetryData?.navigation?.speedLimit
    ? Math.round(telemetryData.navigation.speedLimit * 3.6)
    : 0;
  
  const [displayedLimit, setDisplayedLimit] = useState<number>(initialLimitKmh);
  const [animPhase, setAnimPhase] = useState<'idle' | 'exit' | 'enter'>('idle');

  // Animação em 2 etapas: Encolher -> Trocar Valor -> Expansão com Bounce
  const animateLimitChange = (newLimit: number) => {
    // 1. Fase de Encolhimento (Shrink / Exit)
    setAnimPhase('exit');

    // 2. Troca o número quando está invisível (150ms) e dispara a expansão com Bounce (Enter)
    setTimeout(() => {
      setDisplayedLimit(newLimit);
      setAnimPhase('enter');

      // 3. Estabiliza no tamanho final após o efeito de bounce (350ms)
      setTimeout(() => {
        setAnimPhase('idle');
      }, 350);
    }, 150);
  };

  // --- MODO DEMO: Alterna entre 80 km/h, 60 km/h e 110 km/h ---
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

  // Estilização dinâmica por fase da animação
  let animClasses = 'scale-100 opacity-100 shadow-black/50 border-red-600';

  if (animPhase === 'exit') {
    // Encolhe até sumir no ponto central (150ms)
    animClasses = 'scale-0 opacity-0 border-red-600 transition-all duration-150 ease-in';
  } else if (animPhase === 'enter') {
    // Surge expandindo além do tamanho normal com brilho e efeito mola/bounce
    animClasses = 'scale-110 opacity-100 border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.95)] transition-all duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)]';
  } else if (animPhase === 'idle' && displayedLimit > 0) {
    // Retorna ao tamanho padrão (100%) suavemente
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

      {/* Placa de Trânsito com Efeito Shrink & Pop/Bounce */}
      <div
        className={`w-28 h-28 rounded-full bg-white border-[7px] flex flex-col items-center justify-center shadow-lg transform origin-center ${animClasses}`}
      >
        {/* Valor do Limite */}
        <span className="text-4xl font-black text-slate-900 tracking-tighter leading-none font-sans">
          {displayedLimit > 0 ? displayedLimit.toFixed(0) : '--'}
        </span>

        {/* Unidade */}
        <span className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase mt-0.5 font-sans">
          km/h
        </span>
      </div>
    </div>
  );
};
