// src/contexts/TelemetryContext.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { adaptTelemetryData, NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

interface TelemetryContextType {
  data: NormalizedTelemetryData | null;
  rawData: any | null;
  isConnected: boolean;
  isDemoMode: boolean;
  onEvent: (eventName: string, callback: (payload: any) => void) => () => void;
}

const TelemetryContext = createContext<TelemetryContextType>({
  data: null,
  rawData: null,
  isConnected: false,
  isDemoMode: true,
  onEvent: () => () => {},
});

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<NormalizedTelemetryData | null>(null);
  const [rawData, setRawData] = useState<any | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Referência estática em memória para o comando de debug no console F12
  const lastRawPayloadRef = useRef<any>(null);

  // Gerenciador interno de inscrições de eventos (Event Bus)
  const eventListenersRef = useRef<Map<string, Set<(payload: any) => void>>>(new Map());

  // Lê a variável de ambiente para decidir se roda em Modo DEMO
  const envDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  // Registra a função getRawTelemetry no console do navegador (F12)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).getRawTelemetry = () => {
        return lastRawPayloadRef.current;
      };
    }
  }, []);

  // Sistema Pub/Sub para inscrições de eventos
  const onEvent = useCallback((eventName: string, callback: (payload: any) => void) => {
    if (!eventListenersRef.current.has(eventName)) {
      eventListenersRef.current.set(eventName, new Set());
    }

    const listeners = eventListenersRef.current.get(eventName)!;
    listeners.add(callback);

    // Retorna a função de unsubscribe para limpeza no unmount
    return () => {
      listeners.delete(callback);
      if (listeners.size === 0) {
        eventListenersRef.current.delete(eventName);
      }
    };
  }, []);

  useEffect(() => {
    if (envDemoMode) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;

    const connect = () => {
      try {
        ws = new WebSocket('ws://localhost:8080');

        ws.onopen = () => {
          console.log('[TelemetryClient] Conectado ao servidor de telemetria!');
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            // 1. Snapshot Contínuo de Telemetria
            if (message.type === 'TELEMETRY' || (!message.type && !message.name)) {
              const rawPayload = message.payload || message;
              lastRawPayloadRef.current = rawPayload;
              setRawData(rawPayload);

              const normalizedData = adaptTelemetryData(rawPayload);
              setData(normalizedData);
            } 
            // 2. Disparo de Evento Discreto
            else if (message.type === 'EVENT' && message.name) {
              const listeners = eventListenersRef.current.get(message.name);
              if (listeners) {
                listeners.forEach((callback) => {
                  try {
                    callback(message.payload);
                  } catch (err) {
                    console.error(`[TelemetryClient] Erro no callback do evento ${message.name}:`, err);
                  }
                });
              }
            }
          } catch (err) {
            console.error('[TelemetryClient] Erro ao decodificar JSON do WebSocket:', err);
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          reconnectTimeout = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          ws?.close();
        };
      } catch (err) {
        reconnectTimeout = setTimeout(connect, 3000);
      }
    };

    connect();

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) {
        console.log('[TelemetryClient] Desconectado do servidor de telemetria!');
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      }
    };
  }, [envDemoMode]);

  const isDemoMode = envDemoMode;

  return (
    <TelemetryContext.Provider value={{ data, rawData, isConnected, isDemoMode, onEvent }}>
      {children}
    </TelemetryContext.Provider>
  );
};

export const useTelemetry = () => useContext(TelemetryContext);