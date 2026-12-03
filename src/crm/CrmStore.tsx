import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { mockAppointments, mockPatients, mockRequests, mockServices, mockTasks, mockUsers } from './mockData';
import type { Appointment, CRMRequest, CRMTask, ClinicUser, Patient, Service } from './types';

type WithoutId<T extends { id: string }> = Omit<T, 'id'>;

interface CrmStoreValue {
  patients: Patient[];
  requests: CRMRequest[];
  appointments: Appointment[];
  tasks: CRMTask[];
  services: Service[];
  users: ClinicUser[];
  createPatient: (patient: WithoutId<Patient>) => Patient;
  updatePatient: (patient: Patient) => void;
  deletePatient: (id: string) => void;
  createRequest: (request: WithoutId<CRMRequest>) => CRMRequest;
  updateRequest: (request: CRMRequest) => void;
  deleteRequest: (id: string) => void;
  createAppointment: (appointment: WithoutId<Appointment>) => Appointment;
  updateAppointment: (appointment: Appointment) => void;
  deleteAppointment: (id: string) => void;
  createTask: (task: WithoutId<CRMTask>) => CRMTask;
  updateTask: (task: CRMTask) => void;
  deleteTask: (id: string) => void;
  updateService: (service: Service) => void;
}

const CrmStoreContext = createContext<CrmStoreValue | null>(null);

const makeId = (prefix: string) => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;

export function CrmStoreProvider({ children }: { children: ReactNode }) {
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

export function useCrmStore() {
  const context = useContext(CrmStoreContext);
  if (!context) throw new Error('useCrmStore must be used inside CrmStoreProvider');
  return context;
}
