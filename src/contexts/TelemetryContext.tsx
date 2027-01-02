'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { adaptTelemetryData, NormalizedTelemetryData } from '@/adapters/telemetryAdapter';

/**
 * Context type for event-driven and system status updates.
 * Does NOT trigger re-renders during the continuous 50ms loop!
 */
interface TelemetryEventContextType {
  isConnected: boolean;
  isDemoMode: boolean;
  onEvent: (eventName: string, callback: (payload: any) => void) => () => void;
  getSnapshot: () => NormalizedTelemetryData | null;
}

/**
 * Context type for continuous telemetry data flow.
 * Triggers re-renders at 20 Hz (every 50ms) as data arrives.
 */
interface TelemetryDataContextType {
  data: NormalizedTelemetryData | null;
  rawData: any | null;
}

// Initial context values for TelemetryEventContext and TelemetryDataContext
const TelemetryEventContext = createContext<TelemetryEventContextType>({
  isConnected: false,
  isDemoMode: false,
  onEvent: () => () => {},
  getSnapshot: () => null,
});

const TelemetryDataContext = createContext<TelemetryDataContextType>({
  data: null,
  rawData: null,
});

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // State for normalized telemetry data and raw payload
  const [data, setData] = useState<NormalizedTelemetryData | null>(null);
  const [rawData, setRawData] = useState<any | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Silent references to hold the last telemetry data and raw payload without triggering re-renders
  const lastDataRef = useRef<NormalizedTelemetryData | null>(null);
  const lastRawPayloadRef = useRef<any>(null);

  // Ref to hold event listeners for the Pub/Sub system
  const eventListenersRef = useRef<Map<string, Set<(payload: any) => void>>>(new Map());

  // Determine if the application is running in demo mode based on environment variable
  const envDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  /**
   * Synchronous snapshot retrieval function for the latest telemetry data.
   * Allows gadgets to access the most recent data without waiting for a re-render.
   */
  const getSnapshot = useCallback(() => {
    if (!lastDataRef.current) {
      // console.warn('[TelemetrySnapshot] ⚠️ getSnapshot() called before the first telemetry packet was received.');
    }
    return lastDataRef.current;
  }, []);

  // Expose the last raw telemetry payload to the global window object for debugging purposes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).getRawTelemetry = () => lastRawPayloadRef.current;
    }
  }, []);

  /**
   * Registers an event listener for a specific telemetry event.
   * Returns an unsubscribe function to remove the listener when no longer needed.
   */
  const onEvent = useCallback((eventName: string, callback: (payload: any) => void) => {
    if (!eventListenersRef.current.has(eventName)) {
      eventListenersRef.current.set(eventName, new Set());
    }

    const listeners = eventListenersRef.current.get(eventName)!;
    listeners.add(callback);
    console.log(`[TelemetryBus] 📌 Listener for event "${eventName}" added. Total listeners: ${listeners.size}`);

    // Return an unsubscribe function to remove the listener when no longer needed
    return () => {
      listeners.delete(callback);
      console.log(`[TelemetryBus] 🔌 Listener for event "${eventName}" removed. Remaining listeners: ${listeners.size}`);
      if (listeners.size === 0) {
        eventListenersRef.current.delete(eventName);
      }
    };
  }, []);

  // Main WebSocket lifecycle management effect for connecting to the telemetry server and handling messages
  useEffect(() => {
    if (envDemoMode) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;

    const connect = () => {
      try {
        console.log('[TelemetryClient] 🔄 Connecting to WebSocket server (ws://localhost:8080)...');
        ws = new WebSocket('ws://localhost:8080');

        ws.onopen = () => {
          console.log('[TelemetryClient] ✅ Connected successfully to telemetry server!');
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            // 1. Continuous Telemetry Data Flow (Normalized Data)
            if (message.type === 'TELEMETRY' || (!message.type && !message.name)) {
              const rawPayload = message.payload || message;
              lastRawPayloadRef.current = rawPayload;
              setRawData(rawPayload);

              const normalizedData = adaptTelemetryData(rawPayload);
              lastDataRef.current = normalizedData;
              setData(normalizedData);
            } 

            // 2. Discrete Event Handling (Pub/Sub System)
            else if (message.type === 'EVENT' && message.name) {
              const listeners = eventListenersRef.current.get(message.name);

              // Diagnostic: Notify when an event is broadcasted but no gadget is listening
              if (!listeners || listeners.size === 0) {
                console.info(`[TelemetryEventBus] ℹ️ Event "${message.name}" received but no listeners are registered. Payload:`, message.payload);
                return; // Exit early if no listeners are registered for this event
              }

              console.log(`[TelemetryEventBus] 📣 Dispatching event "${message.name}" to ${listeners.size} listener(s). Payload:`, message.payload);
              listeners.forEach((callback) => {
                try {
                  callback(message.payload);
                } catch (err) {
                  console.error(`[TelemetryEventBus] ❌ Error in event callback ${message.name}:`, err);
                }
              });
            }
          } catch (err) {
            console.error('[TelemetryClient] ❌ Error decoding JSON from WebSocket:', err);
          }
        };

        ws.onclose = () => {
          console.log('[TelemetryClient] ❌ Disconnected from telemetry server! Trying to reconnect in 3 seconds...');
          setIsConnected(false);
          reconnectTimeout = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          console.error('[TelemetryClient] ❌ WebSocket encountered an error. Closing connection and attempting to reconnect...');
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
        console.log('[TelemetryClient] ❌ Disconnected from telemetry server!');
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
 * Hook for event-driven and system status updates.
 * Does NOT trigger re-renders during the continuous 50ms loop!
 */
export const useTelemetryEvents = () => useContext(TelemetryEventContext);

/**
 * Hook for continuous flow gadgets (e.g., FuelInfo, Tachometer).
 * Re-renders at 20 Hz (every 50ms) as data arrives.
 */
export const useTelemetryData = () => useContext(TelemetryDataContext);
