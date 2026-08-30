const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export const api = {
  villages: {
    list: () => request<import('../types').Village[]>('/villages'),
    get: (id: number) => request<import('../types').Village>(`/villages/${id}`),
  },
  sensors: {
    list: () => request<import('../types').Sensor[]>('/sensors'),
    get: (id: string) => request<import('../types').Sensor>(`/sensors/${id}`),
    history: (id: string, hours = 6) =>
      request<import('../types').SensorReading[]>(`/sensors/${id}/history?hours=${hours}`),
  },
  shelters: {
    list: () => request<import('../types').Shelter[]>('/shelters'),
  },
  roads: {
    list: () => request<import('../types').Road[]>('/roads'),
  },
  alerts: {
    list: (status?: string) =>
      request<import('../types').Alert[]>(`/alerts${status ? `?status=${status}` : ''}`),
    dismiss: (id: number) =>
      request<import('../types').Alert>(`/alerts/${id}/dismiss`, { method: 'POST' }),
  },
  incidents: {
    list: (historical?: boolean) =>
      request<import('../types').Incident[]>(
        `/incidents${historical !== undefined ? `?historical=${historical}` : ''}`
      ),
    get: (id: number) => request<import('../types').Incident>(`/incidents/${id}`),
  },
  h3Cells: {
    list: () => request<import('../types').H3CellState[]>('/h3-cells'),
    get: (cellId: string) => request<import('../types').H3CellState>(`/h3-cells/${cellId}`),
  },
  evacuation: {
    plan: (villageId: number) =>
      request<import('../types').EvacuationPlan>(`/evacuation/plan/${villageId}`),
  },
  system: {
    status: () => request<import('../types').SystemStatus>('/system'),
  },
  simulation: {
    control: (payload: Record<string, number | undefined>) =>
      request('/simulation/control', { method: 'POST', body: JSON.stringify(payload) }),
    preset: (preset: string) =>
      request('/simulation/preset', { method: 'POST', body: JSON.stringify({ preset }) }),
    runDisaster: () => request('/simulation/run-disaster', { method: 'POST' }),
  },
};
