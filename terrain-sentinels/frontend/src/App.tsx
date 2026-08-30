import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { TopNav } from './components/TopNav';

import { CommandCenterPage } from './pages/CommandCenterPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { EvacuationPage } from './pages/EvacuationPage';
import { SensorsPage } from './pages/SensorsPage';
import { HistoricalPage } from './pages/HistoricalPage';
import { SystemPage } from './pages/SystemPage';

import { useWebSocketConnection } from './hooks/useWebSocket';

export default function App() {
  const wsConnected = useWebSocketConnection();

  return (
    <BrowserRouter>
      <div className="flex h-screen flex-col overflow-hidden">
        
        <TopNav wsConnected={wsConnected} />

        {/* MAIN SCROLL AREA */}
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <Routes>
            <Route
              path="/"
              element={<Navigate to="/command-center" replace />}
            />

            <Route
              path="/command-center"
              element={<CommandCenterPage />}
            />

            <Route
              path="/live"
              element={<LiveMonitoringPage />}
            />

            <Route
              path="/incidents"
              element={<IncidentsPage />}
            />

            <Route
              path="/evacuation"
              element={<EvacuationPage />}
            />

            <Route
              path="/sensors"
              element={<SensorsPage />}
            />

            <Route
              path="/historical"
              element={<HistoricalPage />}
            />

            <Route
              path="/system"
              element={<SystemPage />}
            />

            <Route
              path="*"
              element={<Navigate to="/command-center" replace />}
            />
          </Routes>
        </main>

      </div>
    </BrowserRouter>
  );
}