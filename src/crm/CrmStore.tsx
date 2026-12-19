import { createContext, type ReactNode, useContext, useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { mockAppointments, mockPatients, mockRequests, mockServices, mockTasks, mockUsers } from './mockData';
import { ApiError, demo, request, setAccessKey } from './api/http';
import type { CRMData, Appointment, CRMRequest, CRMTask, ClinicUser, Patient, Service } from './types';

type WithoutId<T extends { id: string }> = Omit<T, 'id'>;

interface CrmStoreValue {
  patients: Patient[];
  requests: CRMRequest[];
  appointments: Appointment[];
  tasks: CRMTask[];
  services: Service[];
  users: ClinicUser[];
  createPatient: (patient: WithoutId<Patient>) => void;
  updatePatient: (patient: Patient) => void;
  deletePatient: (id: string) => void;
  createRequest: (request: WithoutId<CRMRequest>) => void;
  updateRequest: (request: CRMRequest) => void;
  deleteRequest: (id: string) => void;
  createAppointment: (appointment: WithoutId<Appointment>) => void;
  updateAppointment: (appointment: Appointment) => void;
  deleteAppointment: (id: string) => void;
  createTask: (task: WithoutId<CRMTask>) => void;
  updateTask: (task: CRMTask) => void;
  deleteTask: (id: string) => void;
  updateService: (service: Service) => void;
}

const CrmStoreContext = createContext<CrmStoreValue | null>(null);

const makeId = (prefix: string) => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;

function DemoStore({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(() => mockPatients.map((item) => ({ ...item })));
  const [requests, setRequests] = useState<CRMRequest[]>(() => mockRequests.map((item) => ({ ...item })));
  const [appointments, setAppointments] = useState<Appointment[]>(() => mockAppointments.map((item) => ({ ...item })));
  const [tasks, setTasks] = useState<CRMTask[]>(() => mockTasks.map((item) => ({ ...item })));
  const [services, setServices] = useState<Service[]>(() => mockServices.map((item) => ({ ...item })));

  const value = useMemo<CrmStoreValue>(() => ({
    patients,
    requests,
    appointments,
    tasks,
    services,
    users: mockUsers,
    createPatient: (patient) => {
      const created = { ...patient, id: makeId('patient') };
      setPatients((items) => [created, ...items]);
      return created;
    },
    updatePatient: (patient) => setPatients((items) => items.map((item) => item.id === patient.id ? patient : item)),
    deletePatient: (id) => setPatients((items) => items.map((item) => item.id === id ? { ...item, isArchived: true, updatedAt: new Date().toISOString() } : item)),
    createRequest: (request) => {
      const created = { ...request, id: makeId('request') };
      setRequests((items) => [created, ...items]);
      return created;
    },
    updateRequest: (request) => setRequests((items) => items.map((item) => item.id === request.id ? request : item)),
    deleteRequest: (id) => setRequests((items) => items.filter((item) => item.id !== id)),
    createAppointment: (appointment) => {
      const created = { ...appointment, id: makeId('appointment') };
      setAppointments((items) => [created, ...items]);
      return created;
    },
    updateAppointment: (appointment) => setAppointments((items) => items.map((item) => item.id === appointment.id ? appointment : item)),
    deleteAppointment: (id) => setAppointments((items) => items.filter((item) => item.id !== id)),
    createTask: (task) => {
      const created = { ...task, id: makeId('task') };
      setTasks((items) => [created, ...items]);
      return created;
    },
    updateTask: (task) => setTasks((items) => items.map((item) => item.id === task.id ? task : item)),
    deleteTask: (id) => setTasks((items) => items.filter((item) => item.id !== id)),
    updateService: (service) => setServices((items) => items.map((item) => item.id === service.id ? service : item)),
  }), [appointments, patients, requests, services, tasks]);

  return <CrmStoreContext.Provider value={value}>{children}</CrmStoreContext.Provider>;
}

type LiveData = Omit<CRMData, 'users'>;

export function CrmStoreProvider({ children }: { children: ReactNode }) {
  return demo ? <DemoStore>{children}</DemoStore> : <LiveStore>{children}</LiveStore>;
}

function LiveStore({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LiveData>();
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const revision = useRef(0);
  const busy = useRef(false);

  const showError = (cause: unknown) => {
    if (cause instanceof ApiError && cause.status === 401) {
      setAccessKey('');
      setData(undefined);
      setLocked(true);
    }
    setError(cause instanceof ApiError ? cause.message : 'Нет соединения с сервером. Проверьте подключение.');
  };
  const refresh = useCallback(async () => {
    if (busy.current) return;
    const current = ++revision.current;
    try {
      const result = await request<LiveData>('/api/crm');
      if (current !== revision.current) return;
      setData(result);
      setLocked(false);
      setError('');
    } catch (cause) {
      if (current === revision.current) showError(cause);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => { revision.current++; };
  }, [refresh]);
  useEffect(() => {
    if (!data || error) return;
    const update = () => { if (!document.hidden) void refresh(); };
    const interval = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => { clearInterval(interval); window.removeEventListener('focus', update); };
  }, [data, error, refresh]);

  async function save(path: string, method: string, payload?: unknown) {
    if (busy.current) return;
    busy.current = true;
    revision.current++;
    setSaving(true);
    setError('');
    try {
      await request('/api/crm/' + path, { method, body: JSON.stringify(payload) });
      setData(await request<LiveData>('/api/crm'));
    } catch (cause) {
      showError(cause);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (locked) return <div className="crm-connection">
    <form onSubmit={event => {
      event.preventDefault();
      setAccessKey(String(new FormData(event.currentTarget).get('key') || '').trim());
      event.currentTarget.reset();
      void refresh();
    }}>
      <h1>STARMED CRM</h1><label>Ключ доступа сотрудника
        <input name="key" type="password" required autoComplete="current-password" />
      </label>
      <button className="crm-button crm-button--primary">Войти</button>
      <p role="alert">{error}</p>
    </form>
  </div>;
  if (!data) return <div className="crm-connection">{error || 'Подключаемся к CRM…'}
    {error && <button className="crm-button crm-button--primary" onClick={refresh}>Повторить</button>}
  </div>;
  const value: CrmStoreValue = {
    ...data, users: mockUsers,
    createPatient: item => save('patients', 'POST', item),
    updatePatient: item => save('patients/' + item.id, 'PUT', item),
    deletePatient: id => save('patients/' + id, 'DELETE'),
    createRequest: item => save('requests', 'POST', item),
    updateRequest: item => save('requests/' + item.id, 'PUT', item),
    deleteRequest: id => save('requests/' + id, 'DELETE'),
    createAppointment: item => save('appointments', 'POST', item),
    updateAppointment: item => save('appointments/' + item.id, 'PUT', item),
    deleteAppointment: id => save('appointments/' + id, 'DELETE'),
    createTask: item => save('tasks', 'POST', item),
    updateTask: item => save('tasks/' + item.id, 'PUT', item),
    deleteTask: id => save('tasks/' + id, 'DELETE'),
    updateService: item => save('services/' + item.id, 'PATCH', { isActive: item.isActive }),
  };
  return <CrmStoreContext.Provider value={value}>
    {error && <div role="alert" className="crm-sync-error">{error} <button onClick={refresh}>Обновить данные</button></div>}
    {saving && <div className="crm-saving" role="status">Сохраняем…</div>}
    <div inert={saving}>{children}</div>
  </CrmStoreContext.Provider>;
}

export function useCrmStore() {
  const context = useContext(CrmStoreContext);
  if (!context) throw new Error('useCrmStore must be used inside CrmStoreProvider');
  return context;
}
