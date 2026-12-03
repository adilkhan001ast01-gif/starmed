import { type FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Edit3, Plus, Trash2 } from 'lucide-react';
import { useCrmStore } from '../CrmStore';
import { taskStatusLabels } from '../mockData';
import type { CRMTask, TaskPriority, TaskStatus, TaskType } from '../types';
import { Card, ConfirmDialog, Field, FormShell, Modal, PageHeading, SearchInput, StatusBadge } from '../components/ui';

const taskColumns: { value: TaskStatus; label: string }[] = [
  { value: 'new', label: 'Новые' },
  { value: 'in-progress', label: 'В работе' },
  { value: 'completed', label: 'Выполненные' },
];
const taskTypeLabels: Record<TaskType, string> = { call: 'Звонок', confirmation: 'Подтверждение', 'follow-up': 'Повторный контакт', appointment: 'Запись', other: 'Другое' };

const toLocalDateTimeInput = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
};

const newTask = (assignedTo: string): Omit<CRMTask, 'id'> => {
  const due = new Date(Date.now() + 24 * 60 * 60_000);
  return { title: '', description: '', type: 'call', assignedTo, dueAt: due.toISOString(), priority: 'normal', status: 'new', createdBy: assignedTo, createdAt: new Date().toISOString() };
};

export function TasksPage() {
  const { tasks, patients, users, updateTask, createTask, deleteTask } = useCrmStore();
  const [search, setSearch] = useState('');
  const [assignee, setAssignee] = useState('all');
  const [editing, setEditing] = useState<CRMTask | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CRMTask | null>(null);

  const filtered = useMemo(() => tasks.filter((task) => `${task.title} ${task.description ?? ''}`.toLowerCase().includes(search.toLowerCase()) && (assignee === 'all' || task.assignedTo === assignee) && task.status !== 'cancelled'), [assignee, search, tasks]);

  return <div className="crm-page">
    <PageHeading title="Задачи" subtitle="Звонки, подтверждения и повторные контакты" action={<button type="button" className="crm-button crm-button--primary" onClick={() => setEditing('new')}><Plus />Новая задача</button>} />
    <Card className="crm-kanban-shell">
      <div className="crm-list-toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Поиск по задачам" /><label className="crm-inline-select"><span>Ответственный</span><select value={assignee} onChange={(event) => setAssignee(event.target.value)}><option value="all">Все сотрудники</option>{users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></label><span className="crm-results-count">Задач: {filtered.length}</span></div>
      <div className="crm-kanban">
        {taskColumns.map((column) => {
          const columnTasks = filtered.filter((task) => task.status === column.value);
          return <section className={`crm-kanban-column crm-kanban-column--${column.value}`} key={column.value}>
            <header><h3>{column.label}</h3><span>{columnTasks.length}</span></header>
            <div>{columnTasks.map((task) => {
              const patient = patients.find((item) => item.id === task.patientId);
              const owner = users.find((item) => item.id === task.assignedTo);
              const overdue = task.status !== 'completed' && new Date(task.dueAt) < new Date();
              return <article className="crm-task-card" key={task.id}>
                <div className="crm-task-card__top"><StatusBadge status={taskTypeLabels[task.type]} />{task.priority === 'high' && <span className="crm-priority">Важно</span>}</div>
                <h4>{task.title}</h4>
                {task.description && <p>{task.description}</p>}
                {patient && <span className="crm-task-patient">Пациент: <strong>{patient.fullName}</strong></span>}
                <div className={`crm-task-due${overdue ? ' is-overdue' : ''}`}><Clock3 />{new Date(task.dueAt).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                <footer><span className="crm-owner-avatar">{owner?.initials}</span><div className="crm-task-actions">{task.status !== 'completed' && <button type="button" onClick={() => updateTask({ ...task, status: task.status === 'new' ? 'in-progress' : 'completed', completedAt: task.status === 'in-progress' ? new Date().toISOString() : undefined })}>{task.status === 'new' ? 'В работу' : <><CheckCircle2 />Готово</>}</button>}<button type="button" onClick={() => setEditing(task)} aria-label="Редактировать"><Edit3 /></button><button type="button" onClick={() => setDeleting(task)} aria-label="Удалить"><Trash2 /></button></div></footer>
              </article>;
            })}</div>
          </section>;
        })}
      </div>
    </Card>
    {editing && <TaskModal task={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(task) => { if ('id' in task) updateTask(task); else createTask(task); setEditing(null); }} />}
    {deleting && <ConfirmDialog title="Удалить задачу?" message={`Задача «${deleting.title}» будет удалена.`} onCancel={() => setDeleting(null)} onConfirm={() => { deleteTask(deleting.id); setDeleting(null); }} />}
  </div>;
}

function TaskModal({ task, onClose, onSave }: { task: CRMTask | null; onClose: () => void; onSave: (task: CRMTask | Omit<CRMTask, 'id'>) => void }) {
  const { patients, users } = useCrmStore();
  const [form, setForm] = useState<Omit<CRMTask, 'id'>>(() => task ? { ...task } : newTask(users[0]?.id ?? ''));
  const [dueLocal, setDueLocal] = useState(() => toLocalDateTimeInput(form.dueAt));
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const due = new Date(dueLocal);
    if (!dueLocal || Number.isNaN(due.getTime())) {
      setError('Укажите корректные дату и время срока.');
      return;
    }
    const saved = { ...form, dueAt: due.toISOString() };
    onSave(task ? { ...saved, id: task.id } : saved);
  };
  return <Modal title={task ? 'Редактировать задачу' : 'Новая задача'} onClose={onClose} footer={<><button type="button" className="crm-button crm-button--ghost" onClick={onClose}>Отмена</button><button type="submit" form="task-form" className="crm-button crm-button--primary">Сохранить</button></>}>
    <FormShell id="task-form" onSubmit={submit}>
      <Field label="Название" wide><input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Например, подтвердить запись" /></Field>
      <Field label="Тип"><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as TaskType })}>{Object.entries(taskTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Пациент"><select value={form.patientId ?? ''} onChange={(event) => setForm({ ...form, patientId: event.target.value || undefined })}><option value="">Без пациента</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}</select></Field>
      <Field label="Ответственный"><select value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })}>{users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></Field>
      <Field label="Срок"><input required type="datetime-local" value={dueLocal} onChange={(event) => { setDueLocal(event.target.value); setError(''); }} onInput={(event) => { setDueLocal(event.currentTarget.value); setError(''); }} /></Field>
      <Field label="Приоритет"><select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}><option value="normal">Обычный</option><option value="high">Высокий</option></select></Field>
      <Field label="Статус"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}>{Object.entries(taskStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Описание" wide><textarea value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
      {error && <p className="crm-form-error"><Clock3 />{error}</p>}
    </FormShell>
  </Modal>;
}
