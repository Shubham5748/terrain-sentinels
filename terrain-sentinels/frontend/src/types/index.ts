export type RiskLevel = 'SAFE' | 'WATCH' | 'HIGH' | 'CRITICAL';

export interface Village {
  id: number;
  name: string;
  population: number;
  latitude: number;
  longitude: number;
  h3_cell: string;
  risk_level: RiskLevel;
  risk_score: number;
}

export type SensorType = 'rainfall' | 'soil_moisture' | 'water_level' | 'tilt';

export interface Sensor {
  id: string;
  name: string;
  type: SensorType;
  latitude: number;
  longitude: number;
  h3_cell: string;
  status: 'online' | 'offline';
  battery: number;
  last_seen: string;
  // client-side enrichment from WS stream
  last_value?: number;
  last_unit?: string;
  trend?: 'up' | 'down' | 'flat';
}

export interface SensorReading {
  timestamp: string;
  value: number;
  unit: string;
}

export interface Shelter {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  capacity: number;
  current_occupancy: number;
}

export interface Road {
  id: number;
  name: string;
  start_node: string;
  end_node: string;
  distance: number;
  risk_status: 'clear' | 'at_risk' | 'blocked';
}

export interface RiskBreakdown {
  rainfall: number;
  soil_moisture: number;
  water_level: number;
  ground_movement: number;
  terrain_slope: number;
  historical: number;
  total: number;
}

export interface Alert {
  id: number;
  village_id: number | null;
  alert_type: string;
  severity: RiskLevel;
  risk_score: number;
  created_at: string;
  action_window_minutes: number | null;
  status: 'active' | 'dismissed' | 'resolved';
  reasons: string[];
  village?: string | null;
  population?: number | null;
}

export interface H3CellState {
  h3_cell: string;
  risk_score: number;
  risk_level: RiskLevel;
  risk_momentum: number;
  terrain_slope_risk: number;
  historical_risk: number;
  updated_at: string;
  boundary?: [number, number][];
}

export interface Incident {
  id: number;
  type: string;
  location: string;
  timestamp: string;
  severity: RiskLevel;
  description: string;
  is_historical: string;
  replay_data: { timeline: ReplayFrame[] } | null;
}

export interface ReplayFrame {
  minute: number;
  risk_score: number;
  rainfall_mm_hr: number;
  soil_moisture_pct: number;
  tilt_deg: number;
}

export interface EvacuationPlan {
  village: { id: number; name: string; population: number };
  status: 'ok' | 'no_shelter_available';
  shelter?: Shelter;
  route?: { path: string[]; distance_km: number; time_minutes: number };
  blocked_roads: { id: number; name: string; risk_status: string }[];
}

export interface SystemStatus {
  mqtt: { status: string };
  database: { status: string };
  postgis: { status: string };
  websocket: { status: string };
  sensor_nodes: { online: number; total: number };
  backend: { status: string };
  uptime_seconds: number;
  last_event_at: string | null;
  server_time: string;
}

export interface EventStreamEntry {
  timestamp: string;
  source: string;
  channel: string;
  message: string;
}

// --- WebSocket message envelope ---
export type WSMessageType =
  | 'sensor_reading'
  | 'risk_update'
  | 'village_update'
  | 'alert'
  | 'event_stream'
  | 'evacuation_recommendation';

export interface WSMessage<T = any> {
  type: WSMessageType;
  data: T;
}
