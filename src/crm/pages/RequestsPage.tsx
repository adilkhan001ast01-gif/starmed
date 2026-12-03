import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useCrmStore } from '../CrmStore';
import { requestSourceLabels, requestStatusLabels } from '../mockData';
import type { CRMRequest, RequestSource, RequestStatus } from '../types';
import { Card, ConfirmDialog, EmptyState, Field, FormShell, Modal, PageHeading, Pagination, SearchInput, StatusBadge } from '../components/ui';

const statusOptions = Object.entries(requestStatusLabels) as [RequestStatus, string][];
const sourceOptions = Object.entries(requestSourceLabels) as [RequestSource, string][];

const toLocalDateTimeInput = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
};

const localDateTimeToIso = (value: string) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const emptyForm = (patientId = '', responsibleUserId = ''): Omit<CRMRequest, 'id'> => ({
  patientId,
  source: 'website',
  status: 'new',
  responsibleUserId,
  description: '',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export function RequestsPage() {
  const { patients, services, users, requests, createRequest, updateRequest, deleteRequest } = useCrmStore();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | RequestStatus>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CRMRequest | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CRMRequest | null>(null);
  const pageSize = 6;

  const filtered = useMemo(() => requests.filter((request) => {
    const patient = patients.find((item) => item.id === request.patientId);
    const service = services.find((item) => item.id === request.serviceId);
    const haystack = `${patient?.fullName} ${patient?.phone} ${service?.name} ${request.description}`.toLowerCase();
    return haystack.includes(search.toLowerCase()) && (status === 'all' || request.status === status);
  }), [patients, requests, search, services, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const openNew = () => setEditing('new');
  const resetFilters = () => { setSearch(''); setStatus('all'); setPage(1); };

  return (
    <div className="crm-page">
      <PageHeading title="Заявки" subtitle="Все обращения пациентов в одном рабочем списке" action={<button type="button" className="crm-button crm-button--primary" onClick={openNew}><Plus />Новая заявка</button>} />
      <Card className="crm-list-card">
        <div className="crm-list-toolbar">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Имя, телефон или услуга" />
          <label className="crm-inline-select"><span>Статус</span><select value={status} onChange={(event) => { setStatus(event.target.value as 'all' | RequestStatus); setPage(1); }}><option value="all">Все статусы</option>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {(search || status !== 'all') && <button type="button" className="crm-button crm-button--ghost" onClick={resetFilters}>Сбросить</button>}
          <span className="crm-results-count">Найдено: {filtered.length}</span>
        </div>
        {rows.length ? (
          <div className="crm-data-table-wrap">
            <table className="crm-data-table">
              <thead><tr><th>Пациент</th><th>Услуга</th><th>Источник</th><th>Статус</th><th>Ответственный</th><th aria-label="Действия" /></tr></thead>
              <tbody>{rows.map((request) => {
                const patient = patients.find((item) => item.id === request.patientId);
                const service = services.find((item) => item.id === request.serviceId);
                const responsible = users.find((item) => item.id === request.responsibleUserId);
                return <tr key={request.id}>
                  <td data-label="Пациент"><strong>{patient?.fullName ?? 'Пациент удалён'}</strong><small>{patient?.phone}</small></td>
                  <td data-label="Услуга">{service?.name ?? 'Не выбрана'}</td>
                  <td data-label="Источник">{requestSourceLabels[request.source]}</td>
                  <td data-label="Статус"><select className="crm-status-select" value={request.status} onChange={(event) => updateRequest({ ...request, status: event.target.value as RequestStatus, updatedAt: new Date().toISOString() })}>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><StatusBadge status={requestStatusLabels[request.status]} /></td>
                  <td data-label="Ответственный">{responsible?.fullName}</td>
                  <td className="crm-table-actions"><button type="button" onClick={() => setEditing(request)} aria-label="Редактировать"><Edit3 /></button><button type="button" className="is-danger" onClick={() => setDeleting(request)} aria-label="Удалить"><Trash2 /></button></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        ) : <EmptyState title="Заявки не найдены" text="Измените фильтры или создайте новую заявку." />}
        <div className="crm-list-footer"><span>Показаны {(safePage - 1) * pageSize + (rows.length ? 1 : 0)}–{Math.min(safePage * pageSize, filtered.length)} из {filtered.length}</span><Pagination page={safePage} pages={pages} onChange={setPage} /></div>
      </Card>

      {editing && <RequestModal request={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(request) => { if ('id' in request) updateRequest(request); else createRequest(request); setEditing(null); }} />}
      {deleting && <ConfirmDialog title="Удалить заявку?" message={`Заявка пациента «${patients.find((item) => item.id === deleting.patientId)?.fullName ?? ''}» будет удалена из демонстрационных данных.`} onCancel={() => setDeleting(null)} onConfirm={() => { deleteRequest(deleting.id); setDeleting(null); }} />}
    </div>
  );
}

function RequestModal({ request, onClose, onSave }: { request: CRMRequest | null; onClose: () => void; onSave: (request: CRMRequest | Omit<CRMRequest, 'id'>) => void }) {
  const { patients, services, users } = useCrmStore();
  const [form, setForm] = useState<Omit<CRMRequest, 'id'>>(() => request ? { ...request } : emptyForm(patients[0]?.id, users[0]?.id));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = { ...form, updatedAt: new Date().toISOString() };
    onSave(request ? { ...saved, id: request.id } : saved);
  };
  return <Modal title={request ? 'Редактировать заявку' : 'Новая заявка'} subtitle="Организационные данные обращения" onClose={onClose} footer={<><button type="button" className="crm-button crm-button--ghost" onClick={onClose}>Отмена</button><button type="submit" form="request-form" className="crm-button crm-button--primary">Сохранить</button></>}>
    <FormShell id="request-form" onSubmit={submit}>
      <Field label="Пациент"><select required value={form.patientId} onChange={(event) => setForm({ ...form, patientId: event.target.value })}>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName} — {patient.phone}</option>)}</select></Field>
      <Field label="Услуга"><select value={form.serviceId ?? ''} onChange={(event) => setForm({ ...form, serviceId: event.target.value || undefined })}><option value="">Не выбрана</option>{services.filter((service) => service.isActive).map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></Field>
      <Field label="Источник"><select value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value as RequestSource })}>{sourceOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Статус"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as RequestStatus })}>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Ответственный"><select value={form.responsibleUserId} onChange={(event) => setForm({ ...form, responsibleUserId: event.target.value })}>{users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></Field>
      <Field label="Следующее действие"><input type="datetime-local" value={toLocalDateTimeInput(form.nextActionAt)} onChange={(event) => setForm({ ...form, nextActionAt: localDateTimeToIso(event.target.value) })} /></Field>
      <Field label="Комментарий" wide><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Кратко опишите запрос пациента" /></Field>
    </FormShell>
  </Modal>;
}
