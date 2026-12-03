import { type FormEvent, useMemo, useState } from 'react';
import { CalendarPlus, Clock3, Edit3, Plus, Trash2 } from 'lucide-react';
import { useCrmStore } from '../CrmStore';
import { appointmentStatusLabels } from '../mockData';
import type { Appointment, AppointmentStatus, ConfirmationStatus } from '../types';
import { Card, ConfirmDialog, EmptyState, Field, FormShell, Modal, PageHeading, StatusBadge } from '../components/ui';

const appointmentStatuses = Object.entries(appointmentStatusLabels) as [AppointmentStatus, string][];
const confirmationLabels: Record<ConfirmationStatus, string> = { pending: 'Ожидает ответа', confirmed: 'Подтверждена', declined: 'Отклонена' };

const toLocalDateTimeInput = (value: string) => {
  const date = new Date(value);
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
};

const newAppointment = (patientId: string, serviceId: string, doctorId: string): Omit<Appointment, 'id'> => {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 30 * 60_000);
  return { patientId, serviceId, doctorId, startAt: start.toISOString(), endAt: end.toISOString(), status: 'scheduled', confirmationStatus: 'pending', note: '', createdBy: 'usr-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
};

export function SchedulePage() {
  const { appointments, patients, services, users, updateAppointment, createAppointment, deleteAppointment } = useCrmStore();
  const [dateFilter, setDateFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [editing, setEditing] = useState<Appointment | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Appointment | null>(null);
  const doctors = users.filter((user) => user.role === 'doctor');

  const availableDates = useMemo(() => Array.from(new Set(appointments.map((item) => item.startAt.slice(0, 10)))).sort(), [appointments]);
  const rows = useMemo(() => appointments.filter((item) => (dateFilter === 'all' || item.startAt.startsWith(dateFilter)) && (doctorFilter === 'all' || item.doctorId === doctorFilter)).sort((a, b) => a.startAt.localeCompare(b.startAt)), [appointments, dateFilter, doctorFilter]);

  return <div className="crm-page">
    <PageHeading title="Расписание" subtitle="Записи пациентов и рабочее время врачей" action={<button type="button" className="crm-button crm-button--primary" onClick={() => setEditing('new')}><CalendarPlus />Новая запись</button>} />
    <div className="crm-schedule-layout">
      <Card className="crm-date-panel">
        <h3>Даты приёма</h3>
        <button type="button" className={dateFilter === 'all' ? 'is-active' : ''} onClick={() => setDateFilter('all')}><CalendarPlus /><span><strong>Все записи</strong><small>{appointments.length} событий</small></span></button>
        {availableDates.map((date) => {
          const count = appointments.filter((item) => item.startAt.startsWith(date)).length;
          const value = new Date(`${date}T00:00:00`);
          return <button type="button" key={date} className={dateFilter === date ? 'is-active' : ''} onClick={() => setDateFilter(date)}><span className="crm-date-number">{value.getDate()}</span><span><strong>{value.toLocaleDateString('ru-RU', { weekday: 'long' })}</strong><small>{value.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })} · {count}</small></span></button>;
        })}
      </Card>
      <Card className="crm-appointments-card">
        <div className="crm-list-toolbar"><label className="crm-inline-select"><span>Врач</span><select value={doctorFilter} onChange={(event) => setDoctorFilter(event.target.value)}><option value="all">Все врачи</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>)}</select></label><span className="crm-results-count">Записей: {rows.length}</span></div>
        {rows.length ? <div className="crm-appointment-list">{rows.map((appointment) => {
          const patient = patients.find((item) => item.id === appointment.patientId);
          const service = services.find((item) => item.id === appointment.serviceId);
          const doctor = users.find((item) => item.id === appointment.doctorId);
          const start = new Date(appointment.startAt);
          return <article key={appointment.id} className="crm-appointment-row">
            <time><strong>{start.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</strong><small>{start.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}</small></time>
            <span className="crm-appointment-patient"><i>{patient?.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('')}</i><span><strong>{patient?.fullName ?? 'Пациент удалён'}</strong><small>{patient?.phone}</small></span></span>
            <span><strong>{service?.name}</strong><small>{doctor?.fullName}</small></span>
            <StatusBadge status={appointmentStatusLabels[appointment.status]} />
            <select aria-label="Статус записи" value={appointment.status} onChange={(event) => updateAppointment({ ...appointment, status: event.target.value as AppointmentStatus, updatedAt: new Date().toISOString() })}>{appointmentStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <span className="crm-table-actions"><button type="button" onClick={() => setEditing(appointment)} aria-label="Редактировать"><Edit3 /></button><button type="button" className="is-danger" onClick={() => setDeleting(appointment)} aria-label="Удалить"><Trash2 /></button></span>
          </article>;
        })}</div> : <EmptyState title="Записей нет" text="Выберите другую дату или создайте новую запись." />}
      </Card>
    </div>
    {editing && <AppointmentModal appointment={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(appointment) => { if ('id' in appointment) updateAppointment(appointment); else createAppointment(appointment); setEditing(null); }} />}
    {deleting && <ConfirmDialog title="Удалить запись?" message="Запись исчезнет из демонстрационного расписания." onCancel={() => setDeleting(null)} onConfirm={() => { deleteAppointment(deleting.id); setDeleting(null); }} />}
  </div>;
}

function AppointmentModal({ appointment, onClose, onSave }: { appointment: Appointment | null; onClose: () => void; onSave: (value: Appointment | Omit<Appointment, 'id'>) => void }) {
  const { appointments, patients, services, users } = useCrmStore();
  const doctors = users.filter((item) => item.role === 'doctor');
  const initialAppointment = useMemo(() => appointment ? { ...appointment } : newAppointment(patients[0]?.id ?? '', services[0]?.id ?? '', doctors[0]?.id ?? ''), [appointment, doctors, patients, services]);
  const [form, setForm] = useState<Omit<Appointment, 'id'>>(initialAppointment);
  const [startLocal, setStartLocal] = useState(() => toLocalDateTimeInput(initialAppointment.startAt));
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const start = new Date(startLocal);
    const service = services.find((item) => item.id === form.serviceId);
    if (Number.isNaN(start.getTime())) { setError('Укажите корректные дату и время начала.'); return; }
    const end = new Date(start.getTime() + (service?.durationMinutes ?? 30) * 60_000);
    const collision = appointments.some((item) => item.id !== appointment?.id && item.doctorId === form.doctorId && !['cancelled', 'no-show'].includes(item.status) && new Date(item.startAt) < end && new Date(item.endAt) > start);
    if (collision) { setError('У этого врача уже есть запись на пересекающееся время.'); return; }
    const saved = { ...form, startAt: start.toISOString(), endAt: end.toISOString(), updatedAt: new Date().toISOString() };
    onSave(appointment ? { ...saved, id: appointment.id } : saved);
  };

  return <Modal title={appointment ? 'Изменить запись' : 'Новая запись'} subtitle="Backend позже повторно проверит свободное время" onClose={onClose} footer={<><button type="button" className="crm-button crm-button--ghost" onClick={onClose}>Отмена</button><button type="submit" form="appointment-form" className="crm-button crm-button--primary"><Plus />Сохранить</button></>}>
    <FormShell id="appointment-form" onSubmit={submit}>
      <Field label="Пациент"><select required value={form.patientId} onChange={(event) => setForm({ ...form, patientId: event.target.value })}>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}</select></Field>
      <Field label="Услуга"><select required value={form.serviceId} onChange={(event) => setForm({ ...form, serviceId: event.target.value })}>{services.filter((service) => service.isActive).map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMinutes} мин</option>)}</select></Field>
      <Field label="Врач"><select required value={form.doctorId} onChange={(event) => setForm({ ...form, doctorId: event.target.value })}>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>)}</select></Field>
      <Field label="Начало"><input required type="datetime-local" value={startLocal} onChange={(event) => { setStartLocal(event.target.value); setError(''); }} onInput={(event) => { setStartLocal(event.currentTarget.value); setError(''); }} /></Field>
      <Field label="Статус"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as AppointmentStatus })}>{appointmentStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Подтверждение"><select value={form.confirmationStatus} onChange={(event) => setForm({ ...form, confirmationStatus: event.target.value as ConfirmationStatus })}>{Object.entries(confirmationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Комментарий" wide><textarea value={form.note ?? ''} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Организационная заметка" /></Field>
      {error && <p className="crm-form-error"><Clock3 />{error}</p>}
    </FormShell>
  </Modal>;
}
