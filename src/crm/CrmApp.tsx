import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CrmStoreProvider } from './CrmStore';
import { CrmLayout } from './components/CrmLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ApiClientsPage } from './pages/ApiClientsPage';
import { PatientsPage } from './pages/PatientsPage';
import { ReportsPage } from './pages/ReportsPage';
import { RequestsPage } from './pages/RequestsPage';
import { SchedulePage } from './pages/SchedulePage';
import { SettingsPage } from './pages/SettingsPage';
import { TasksPage } from './pages/TasksPage';

export function CrmApp() {
  useEffect(() => {
    document.title = 'STARMED CRM';
  }, []);

  return (
    <BrowserRouter basename="/crm">
      <CrmStoreProvider>
        <Routes>
          <Route element={<CrmLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="api-clients" element={<ApiClientsPage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Route>
        </Routes>
      </CrmStoreProvider>
    </BrowserRouter>
  );
}
