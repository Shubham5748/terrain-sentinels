import { useEffect, useRef, useState } from 'react';
import { terrainSocket } from '../services/socket';
import type { WSMessageType } from '../types';

/** Subscribes to one WS event type and calls the handler on every message.
 * Handler is kept in a ref so the effect never needs to re-subscribe. */
export function useWebSocketEvent<T = any>(type: WSMessageType, handler: (data: T) => void) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const unsubscribe = terrainSocket.on(type, (data) => handlerRef.current(data));
    return () => {
      unsubscribe();
    };
  }, [type]);
}

export function useWebSocketConnection() {
  const [connected, setConnected] = useState(terrainSocket.isConnected);

  useEffect(() => {
    terrainSocket.connect();
    const unsubscribe = terrainSocket.onConnectionChange(setConnected);
    return () => {
      unsubscribe();
    };
  }, []);

  return connected;
}
