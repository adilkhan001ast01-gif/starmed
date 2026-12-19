import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, UserRound } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCrmStore } from '../CrmStore';
import type { Patient, PreferredChannel } from '../types';
import { Card, ConfirmDialog, EmptyState, Field, FormShell, Modal, PageHeading, Pagination, SearchInput, StatusBadge } from '../components/ui';

const channelLabels: Record<PreferredChannel, string> = { phone: 'Телефон', whatsapp: 'WhatsApp', sms: 'SMS', email: 'Email' };

const newPatient = (responsibleUserId: string): Omit<Patient, 'id'> => ({
  fullName: '',
  phone: '',
  email: '',
  preferredChannel: 'phone',
  consentGiven: false,
  responsibleUserId,
  note: '',
  isArchived: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export function PatientsPage() {
  const { patients, appointments, users, createPatient, updatePatient, deletePatient } = useCrmStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Patient | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Patient | null>(null);
  const pageSize = 7;

  useEffect(() => {
    const value = searchParams.get('search') ?? '';
    setSearch(value);
    setPage(1);
  }, [searchParams]);

  const filtered = useMemo(() => patients.filter((patient) => {
    const matches = `${patient.fullName} ${patient.phone} ${patient.email ?? ''}`.toLowerCase().includes(search.toLowerCase());
    return matches && (showArchived || !patient.isArchived);
  }), [patients, search, showArchived]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    value ? setSearchParams({ search: value }) : setSearchParams({});
  };

  return <div className="crm-page">
    <PageHeading title="Пациенты" subtitle="Контакты и организационная история взаимодействий" action={<button type="button" className="crm-button crm-button--primary" onClick={() => setEditing('new')}><Plus />Добавить пациента</button>} />
    <Card className="crm-list-card">
      <div className="crm-list-toolbar">
        <SearchInput value={search} onChange={updateSearch} placeholder="Имя, телефон или email" />
        <label className="crm-checkbox"><input type="checkbox" checked={showArchived} onChange={(event) => { setShowArchived(event.target.checked); setPage(1); }} /><span>Показать архив</span></label>
        <span className="crm-results-count">Пациентов: {filtered.length}</span>
      </div>
      {rows.length ? <div className="crm-data-table-wrap"><table className="crm-data-table"><thead><tr><th>Пациент</th><th>Контакты</th><th>Канал</th><th>Ближайшая запись</th><th>Ответственный</th><th aria-label="Действия" /></tr></thead><tbody>
        {rows.map((patient) => {
          const next = appointments.filter((item) => item.patientId === patient.id && !['cancelled', 'completed', 'no-show'].includes(item.status)).sort((a, b) => a.startAt.localeCompare(b.startAt))[0];
          const responsible = users.find((item) => item.id === patient.responsibleUserId);
          return <tr key={patient.id}>
            <td data-label="Пациент"><span className="crm-person-cell"><i>{patient.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('')}</i><span><strong>{patient.fullName}</strong><small>{patient.birthDate ? new Date(patient.birthDate).toLocaleDateString('ru-RU') : 'Дата рождения не указана'}</small></span></span></td>
            <td data-label="Контакты"><strong>{patient.phone}</strong><small>{patient.email || 'Email не указан'}</small></td>
            <td data-label="Канал">{channelLabels[patient.preferredChannel]}</td>
            <td data-label="Ближайшая запись">{next ? <span>{new Date(next.startAt).toLocaleDateString('ru-RU')}<small>{new Date(next.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</small></span> : <StatusBadge status="Нет записи" />}</td>
            <td data-label="Ответственный">{responsible?.fullName}</td>
            <td className="crm-table-actions"><button type="button" onClick={() => setEditing(patient)} aria-label="Редактировать"><Edit3 /></button><button type="button" className="is-danger" onClick={() => setDeleting(patient)} aria-label="Удалить"><Trash2 /></button></td>
          </tr>;
        })}
      </tbody></table></div> : <EmptyState title="Пациенты не найдены" text="Проверьте поиск или добавьте новую карточку пациента." />}
      <div className="crm-list-footer"><span>Показано {rows.length} из {filtered.length}</span><Pagination page={safePage} pages={pages} onChange={setPage} /></div>
    </Card>
    {editing && <PatientModal patient={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(patient) => { if ('id' in patient) updatePatient(patient); else createPatient(patient); setEditing(null); }} />}
    {deleting && <ConfirmDialog title="Архивировать пациента?" message={`Карточка «${deleting.fullName}» будет скрыта из активного списка, но связи с заявками и записями сохранятся.`} onCancel={() => setDeleting(null)} onConfirm={() => { deletePatient(deleting.id); setDeleting(null); }} />}
  </div>;
}

function PatientModal({ patient, onClose, onSave }: { patient: Patient | null; onClose: () => void; onSave: (patient: Patient | Omit<Patient, 'id'>) => void }) {
  const { users } = useCrmStore();
  const [form, setForm] = useState<Omit<Patient, 'id'>>(() => patient ? { ...patient } : newPatient(users[0]?.id ?? ''));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = { ...form, updatedAt: new Date().toISOString() };
    onSave(patient ? { ...saved, id: patient.id } : saved);
  };
  return <Modal title={patient ? 'Редактировать пациента' : 'Новый пациент'} subtitle="Только контактные и организационные данные" onClose={onClose} footer={<><button type="button" className="crm-button crm-button--ghost" onClick={onClose}>Отмена</button><button type="submit" form="patient-form" className="crm-button crm-button--primary">Сохранить</button></>}>
    <FormShell id="patient-form" onSubmit={submit}>
      <Field label="ФИО"><input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="Например, Алия Нуржанова" /></Field>
      <Field label="Телефон"><input required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+7 700 000 00 00" /></Field>
      <Field label="Email"><input type="email" value={form.email ?? ''} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="patient@example.kz" /></Field>
      <Field label="Дата рождения"><input type="date" value={form.birthDate?.slice(0, 10) ?? ''} onChange={(event) => setForm({ ...form, birthDate: event.target.value || undefined })} /></Field>
      <Field label="Предпочтительный канал"><select value={form.preferredChannel} onChange={(event) => setForm({ ...form, preferredChannel: event.target.value as PreferredChannel })}>{Object.entries(channelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Ответственный"><select value={form.responsibleUserId} onChange={(event) => setForm({ ...form, responsibleUserId: event.target.value })}>{users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></Field>
      <Field label="Комментарий" wide><textarea value={form.note ?? ''} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Организационная заметка, без медицинского диагноза" /></Field>
      <label className="crm-checkbox crm-field--wide"><input type="checkbox" checked={form.consentGiven} onChange={(event) => setForm({ ...form, consentGiven: event.target.checked })} /><span>Получено согласие на обработку контактных данных</span></label>
    </FormShell>
  </Modal>;
}
