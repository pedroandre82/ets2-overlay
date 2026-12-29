// src/components/gadgets/core/SystemStatus.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { GadgetProps } from '@/types/gadget';
import { useTelemetryEvents } from '@/contexts/TelemetryContext';

export const SystemStatus: React.FC<GadgetProps> = ({ isDemoMode = false }) => {
  const { onEvent, isConnected, getSnapshot } = useTelemetryEvents();

  const initialData = getSnapshot();
  
  const [serverConnected, setServerConnected] = useState<boolean>(true); // Inicialmente assume que o servidor está conectado
  const [gameConnected, setGameConnected] = useState<boolean>(initialData?.system?.sdkActive ?? false);
  const [gamePaused, setGamePaused] = useState<boolean>(initialData?.system?.paused ?? false);
  
  // MODO DEMO: Dados simulados para exibição
  useEffect(() => {
    if (!isDemoMode) return;

    setServerConnected(true);
    setGameConnected(false);
    setGamePaused(false);

  }, [isDemoMode]);

  // Atualiza o estado com base nos eventos recebidos da telemetria
  useEffect(() => {
    if (isDemoMode) return;

    const unsubSDK = onEvent('SDK_STATUS', (payload: { connected: boolean }) => {
      setGameConnected(payload.connected);
    });

    const unsubPause = onEvent('PAUSE_STATUS', (payload: { isPaused: boolean }) => {
      setGamePaused(payload.isPaused);
    });

    return () => {
      unsubSDK();
      unsubPause();
    };
  }, [isDemoMode, onEvent]);

  // Atualiza o estado do servidor com base na conexão WebSocket
  useEffect(() => {
    if (isDemoMode) {
      setServerConnected(true);
      return;
    }

    setServerConnected(isConnected);
  }, [isConnected, isDemoMode]);

  return (
    <div className="w-full h-full bg-slate-900/80 border border-slate-700/60 rounded p-2 flex flex-col justify-between text-xs font-mono select-none backdrop-blur-sm">
      {/* Indicadores de Status */}
      <div className="space-y-1 my-auto">

        {/* Status do Servidor Backend */}
        <div className="flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">Server:</span>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                serverConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'
              }`}
            />
            <span className={serverConnected ? 'text-emerald-400 font-semibold' : 'text-red-400'}>
              {serverConnected ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>

        {/* Status do Jogo (SDK) */}
        <div className="flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">SDK:</span>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                gameConnected ? 'bg-cyan-400' : 'bg-red-500'
              }`}
            />
            <span className={gameConnected ? 'text-cyan-400 font-semibold' : 'text-red-400'}>
              {gameConnected ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>

        {/* Status de Pausa do Jogo */}
        <div className="flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">State:</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              isDemoMode
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : !gameConnected
                ? 'bg-slate-800 text-slate-500'
                : gamePaused
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}
          >
            { isDemoMode
              ? 'DEMO' 
              : !gameConnected ? 'UNAVAILABLE' 
              : gamePaused ? 'PAUSED' 
              : 'ON GAME'}
          </span>
        </div>
      </div>
    </div>
  );
};
