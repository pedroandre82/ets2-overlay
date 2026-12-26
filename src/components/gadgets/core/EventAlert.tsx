'use client';

import React, { useState, useEffect, useRef } from 'react';
import { GadgetProps } from '@/types/gadget';
import { NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

interface DisplayEvent {
  type: 'fine' | 'tollgate' | 'transport' | 'refuel' | 'delivery' | 'cancellation';
  title: string;
  subtitle?: string;
  value: string;
  colorScheme: {
    bg: string;
    border: string;
    text: string;
    badgeBg: string;
  };
}

// Formata strings brancas de infração da SDK para inglês legível
const formatOffence = (rawOffence: string): string => {
  if (!rawOffence) return 'FINED';
  // const lower = rawOffence.toLowerCase();
  // if (lower === 'no_lights') return 'NO LIGHTS';
  // if (lower.includes('speed')) return 'SPEEDING';
  // if (lower.includes('red') && lower.includes('light')) return 'RED LIGHT';
  // if (lower.includes('crash') || lower.includes('collision')) return 'CRASH';
  // if (lower.includes('wrong') || lower.includes('way')) return 'WRONG WAY';
  // if (lower.includes('rest') || lower.includes('sleeper')) return 'REST REQUIRED';
  return rawOffence.toUpperCase().replace(/_/g, ' ');
};

export const EventAlertGadget: React.FC<GadgetProps> = ({ isDemoMode = false, data }) => {
  const [activeEvent, setActiveEvent] = useState<DisplayEvent | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const telemetryData = data as NormalizedTelemetryData | undefined;
  const events = telemetryData?.events;

  // Função centralizadora com temporizador de encerramento
  const triggerEvent = (event: DisplayEvent, durationMs: number = 8000) => {
    setActiveEvent(event);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setActiveEvent(null);
    }, durationMs);
  };

  // Monitoramento da telemetria em tempo real
  useEffect(() => {
    if (isDemoMode || !events) return;

    // Fila por ordem de prioridade
    if (events.delivery) {
      triggerEvent({
        type: 'delivery',
        title: 'JOB DELIVERED',
        subtitle: `${events.delivery.distanceKm} km completed`,
        value: `+ € ${events.delivery.revenue.toLocaleString()}`,
        colorScheme: {
          bg: 'bg-emerald-950/90',
          border: 'border-emerald-500/80',
          text: 'text-emerald-400',
          badgeBg: 'bg-emerald-500/20 text-emerald-300',
        },
      }, 12000);
    } else if (events.cancellation) {
      triggerEvent({
        type: 'cancellation',
        title: 'JOB CANCELLED',
        subtitle: 'Penalty Fee',
        value: `- € ${events.cancellation.penalty.toLocaleString()}`,
        colorScheme: {
          bg: 'bg-rose-950/90',
          border: 'border-rose-500/80',
          text: 'text-rose-400',
          badgeBg: 'bg-rose-500/20 text-rose-300',
        },
      }, 10000);
    } else if (events.fine) {
      triggerEvent({
        type: 'fine',
        title: 'FINE ISSUED',
        subtitle: formatOffence(events.fine.offence),
        value: `- € ${events.fine.amount.toLocaleString()}`,
        colorScheme: {
          bg: 'bg-red-950/90',
          border: 'border-red-500/80',
          text: 'text-red-400',
          badgeBg: 'bg-red-500/20 text-red-300',
        },
      }, 8000);
    } else if (events.refuel) {
      triggerEvent({
        type: 'refuel',
        title: 'REFUELED',
        subtitle: 'Tank Refill',
        value: `${events.refuel.amount} L`,
        colorScheme: {
          bg: 'bg-amber-950/90',
          border: 'border-amber-500/80',
          text: 'text-amber-400',
          badgeBg: 'bg-amber-500/20 text-amber-300',
        },
      }, 8000);
    } else if (events.transport) {
      const isFerry = events.transport.type === 'ferry';
      triggerEvent({
        type: 'transport',
        title: isFerry ? 'FERRY TRIP' : 'TRAIN TRIP',
        subtitle: 'Transit Fare',
        value: `- € ${events.transport.payAmount.toLocaleString()}`,
        colorScheme: {
          bg: isFerry ? 'bg-cyan-950/90' : 'bg-orange-950/90',
          border: isFerry ? 'border-cyan-500/80' : 'border-orange-500/80',
          text: isFerry ? 'text-cyan-400' : 'text-orange-400',
          badgeBg: isFerry ? 'bg-cyan-500/20 text-cyan-300' : 'bg-orange-500/20 text-orange-300',
        },
      }, 8000);
    } else if (events.tollgate) {
      triggerEvent({
        type: 'tollgate',
        title: 'TOLLGATE',
        subtitle: 'Toll Fee Paid',
        value: `- € ${events.tollgate.payAmount.toLocaleString()}`,
        colorScheme: {
          bg: 'bg-blue-950/90',
          border: 'border-blue-500/80',
          text: 'text-blue-400',
          badgeBg: 'bg-blue-500/20 text-blue-300',
        },
      }, 6000);
    }
  }, [events, isDemoMode]);

  // MODO DEMO: Ciclo contínuo de testes
  useEffect(() => {
    if (!isDemoMode) return;

    const demoEvents: DisplayEvent[] = [
      {
        type: 'fine',
        title: 'FINE ISSUED',
        subtitle: 'SPEEDING',
        value: '- € 550',
        colorScheme: { bg: 'bg-red-950/90', border: 'border-red-500/80', text: 'text-red-400', badgeBg: 'bg-red-500/20 text-red-300' },
      },
      {
        type: 'tollgate',
        title: 'TOLLGATE',
        subtitle: 'Toll Fee Paid',
        value: '- € 45',
        colorScheme: { bg: 'bg-blue-950/90', border: 'border-blue-500/80', text: 'text-blue-400', badgeBg: 'bg-blue-500/20 text-blue-300' },
      },
      {
        type: 'transport',
        title: 'FERRY TRIP',
        subtitle: 'Transit Fare',
        value: '- € 300',
        colorScheme: { bg: 'bg-cyan-950/90', border: 'border-cyan-500/80', text: 'text-cyan-400', badgeBg: 'bg-cyan-500/20 text-cyan-300' },
      },
      {
        type: 'delivery',
        title: 'JOB DELIVERED',
        subtitle: '450 km completed',
        value: '+ € 14,250',
        colorScheme: { bg: 'bg-emerald-950/90', border: 'border-emerald-500/80', text: 'text-emerald-400', badgeBg: 'bg-emerald-500/20 text-emerald-300' },
      },
    ];

    let idx = 0;
    const interval = setInterval(() => {
      triggerEvent(demoEvents[idx % demoEvents.length], 7000);
      idx++;
    }, 10000);

    return () => {
      clearInterval(interval);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isDemoMode]);

  // Estado Standby / Neutro quando não há nenhum evento ativo
  if (!activeEvent) {
    return (
      <div className="w-full h-full bg-slate-900/40 border border-slate-800/60 rounded p-2 flex flex-col items-center justify-center select-none font-mono opacity-40">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
          NO EVENTS
        </span>
      </div>
    );
  }

  return (
    <div className={`w-full h-full ${activeEvent.colorScheme.bg} border ${activeEvent.colorScheme.border} rounded p-2 flex flex-col justify-between select-none relative overflow-hidden backdrop-blur-md font-mono transition-all duration-300`}>
      {/* Badge DEMO */}
      {isDemoMode && (
        <span className="absolute top-1 right-1 text-[7px] font-bold bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30 z-10">
          DEMO
        </span>
      )}

      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <span className={`text-[9px] font-black tracking-wider uppercase ${activeEvent.colorScheme.text}`}>
          {activeEvent.title}
        </span>
      </div>

      {/* Conteúdo Central */}
      <div className="my-auto text-center">
        {activeEvent.subtitle && (
          <span className="text-[10px] font-bold text-slate-300 block uppercase truncate">
            {activeEvent.subtitle}
          </span>
        )}
        <span className={`text-lg font-black ${activeEvent.colorScheme.text} leading-none mt-1 block`}>
          {activeEvent.value}
        </span>
      </div>

      {/* Rodapé / Status Bar */}
      {/* <div className={`w-full ${activeEvent.colorScheme.badgeBg} rounded text-center py-0.5 border border-white/5`}>
        <span className="text-[7px] font-bold uppercase tracking-widest">
          LOGGED
        </span>
      </div> */}
    </div>
  );
};
