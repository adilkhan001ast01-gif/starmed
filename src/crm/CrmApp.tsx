import { demo } from './api/http';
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
    <BrowserRouter basename={import.meta.env.BASE_URL + 'crm'}>
      <CrmStoreProvider>
        <Routes>
          <Route element={<CrmLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="api-clients" element={demo
              ? <div className="crm-page">
                  <h1>Клиенты API</h1>
                  <p>В демоверсии на GitHub Pages база клиентов отключена.</p>
                  <a href="https://github.com/adilkhan001ast01-gif/starmed/tree/main/backend">Открыть код и инструкцию по запуску API</a>
                </div>
              : <ApiClientsPage />} />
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
