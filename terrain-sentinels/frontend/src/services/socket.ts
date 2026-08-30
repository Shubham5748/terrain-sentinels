import type { WSMessage, WSMessageType } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';

type Listener = (data: any) => void;

class TerrainSocket {
  private ws: WebSocket | null = null;
  private listeners: Map<WSMessageType, Set<Listener>> = new Map();
  private connectionListeners: Set<(connected: boolean) => void> = new Set();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private manuallyClosed = false;
  public isConnected = false;

  connect() {
    this.manuallyClosed = false;
    this._open();
  }

  private _open() {
    try {
      this.ws = new WebSocket(WS_URL);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.isConnected = true;
      this.connectionListeners.forEach((cb) => cb(true));
    };

    this.ws.onclose = () => {
      this.isConnected = false;
      this.connectionListeners.forEach((cb) => cb(false));
      if (!this.manuallyClosed) this._scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };

    this.ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);
        const set = this.listeners.get(msg.type);
        set?.forEach((cb) => cb(msg.data));
      } catch {
        // ignore malformed frames
      }
    };
  }

  private _scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._open();
    }, 3000);
  }

  disconnect() {
    this.manuallyClosed = true;
    this.ws?.close();
  }

  on(type: WSMessageType, listener: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
    return () => this.listeners.get(type)?.delete(listener);
  }

  onConnectionChange(listener: (connected: boolean) => void) {
    this.connectionListeners.add(listener);
    return () => this.connectionListeners.delete(listener);
  }
}

export const terrainSocket = new TerrainSocket();
