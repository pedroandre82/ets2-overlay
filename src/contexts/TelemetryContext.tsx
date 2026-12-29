'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { adaptTelemetryData, NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

// Contexto de Eventos e Estado do Sistema
interface TelemetryEventContextType {
  isConnected: boolean;
  isDemoMode: boolean;
  onEvent: (eventName: string, callback: (payload: any) => void) => () => void;
  getSnapshot: () => NormalizedTelemetryData | null;
}

// Contexto de Dados Contínuos (Atualiza constantemente)
interface TelemetryDataContextType {
  data: NormalizedTelemetryData | null;
  rawData: any | null;
}

const TelemetryEventContext = createContext<TelemetryEventContextType>({
  isConnected: false,
  isDemoMode: true,
  onEvent: () => () => {},
  getSnapshot: () => null,
});

const TelemetryDataContext = createContext<TelemetryDataContextType>({
  data: null,
  rawData: null,
});

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<NormalizedTelemetryData | null>(null);
  const [rawData, setRawData] = useState<any | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Referência silenciosa do último snapshot para a função getSnapshot()
  const lastDataRef = useRef<NormalizedTelemetryData | null>(null);
  const lastRawPayloadRef = useRef<any>(null);

  // Gerenciador interno de inscrições de eventos (Event Bus)
  const eventListenersRef = useRef<Map<string, Set<(payload: any) => void>>>(new Map());

  // Lê a variável de ambiente para decidir se roda em Modo DEMO
  const envDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  // Função síncrona para "espiar" a telemetria atual sem se inscrever nos re-renders de 50ms
  const getSnapshot = useCallback(() => lastDataRef.current, []);

  // Registra a função getRawTelemetry no console do navegador (F12)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).getRawTelemetry = () => lastRawPayloadRef.current;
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
              
              // Atualiza a Ref silenciosa primeiro (para o getSnapshot)
              lastDataRef.current = normalizedData;
              
              // Atualiza o estado contínuo (dispara render nos consumidores do useTelemetryData)
              setData(normalizedData);
            } 
            // 2. Disparo de Evento Discreto (Pub/Sub)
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
    <TelemetryEventContext.Provider value={{ isConnected, isDemoMode, onEvent, getSnapshot }}>
      <TelemetryDataContext.Provider value={{ data, rawData }}>
        {children}
      </TelemetryDataContext.Provider>
    </TelemetryEventContext.Provider>
  );
};

/**
 * Hook para gadgets orientados a eventos (ex: SpeedAlert, SystemStatus, Alertas de Multa).
 * NÃO RE-RENDERIZA durante o loop continuo de 50ms!
 */
export const useTelemetryEvents = () => useContext(TelemetryEventContext);

/**
 * Hook para gadgets de fluxo continuo (ex: SpeedAndGear, FuelInfo, Tachometer).
 * Re-renderiza a 20 Hz (a cada 50ms) conforme os dados chegam.
 */
export const useTelemetryData = () => useContext(TelemetryDataContext);
