import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Plus, RefreshCw, Server, Trash2, X } from 'lucide-react';
import { clientsApi, type ApiClient } from '../api/clientsApi';
import { Card, ConfirmDialog, EmptyState, PageHeading, StatusBadge } from '../components/ui';

export function ApiClientsPage() {
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleting, setDeleting] = useState<ApiClient | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setClients(await clientsApi.getAll());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить клиентов');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const createClient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Введите имя клиента');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const created = await clientsApi.create(trimmedName);
      setClients((items) => [...items, created]);
      setName('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось создать клиента');
    } finally {
      setBusy(false);
    }
  };

  const startEditing = (client: ApiClient) => {
    setEditingId(client.id);
    setEditingName(client.name);
    setError('');
  };

  const saveClient = async (id: number) => {
    const trimmedName = editingName.trim();

    if (!trimmedName) {
      setError('Имя клиента не может быть пустым');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const updated = await clientsApi.update(id, trimmedName);
      setClients((items) => items.map((item) => item.id === id ? updated : item));
      setEditingId(null);
      setEditingName('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось обновить клиента');
    } finally {
      setBusy(false);
    }
  };

  const deleteClient = async () => {
    if (!deleting) return;

    setBusy(true);
    setError('');

    try {
      await clientsApi.delete(deleting.id);
      setClients((items) => items.filter((item) => item.id !== deleting.id));
      setDeleting(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось удалить клиента');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="crm-page">
      <PageHeading
        title="Клиенты API"
        subtitle="Этот список загружается из Backend на порту 3000"
        action={(
          <button type="button" className="crm-button crm-button--ghost" onClick={() => void loadClients()} disabled={loading || busy}>
            <RefreshCw />Обновить
          </button>
        )}
      />

      <Card className="crm-api-card">
        <div className="crm-api-status">
          <span className="crm-api-status__icon"><Server /></span>
          <span>
            <strong>REST API STARMED</strong>
            <small>GET · POST · PATCH · DELETE /api/clients</small>
          </span>
          <StatusBadge status={error ? 'Ошибка подключения' : 'Backend подключён'} />
        </div>

        <form className="crm-api-create" onSubmit={createClient}>
          <label htmlFor="api-client-name">Имя нового клиента</label>
          <div>
            <input
              id="api-client-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Например, Данияр"
              disabled={busy}
            />
            <button type="submit" className="crm-button crm-button--primary" disabled={busy}>
              <Plus />Добавить
            </button>
          </div>
        </form>

        {error && <p className="crm-api-error" role="alert">{error}. Проверьте, что Backend запущен на порту 3000.</p>}

        {loading ? (
          <div className="crm-api-loading">Загружаем клиентов с сервера…</div>
        ) : clients.length ? (
          <div className="crm-data-table-wrap">
            <table className="crm-data-table crm-api-table">
              <thead><tr><th>ID</th><th>Имя клиента</th><th>Источник</th><th aria-label="Действия" /></tr></thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td data-label="ID"><strong>#{client.id}</strong></td>
                    <td data-label="Имя клиента">
                      {editingId === client.id ? (
                        <input
                          className="crm-api-edit-input"
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          autoFocus
                          disabled={busy}
                        />
                      ) : <strong>{client.name}</strong>}
                    </td>
                    <td data-label="Источник"><StatusBadge status="Backend API" /></td>
                    <td className="crm-table-actions">
                      {editingId === client.id ? (
                        <>
                          <button type="button" onClick={() => void saveClient(client.id)} disabled={busy} aria-label="Сохранить"><Check /></button>
                          <button type="button" onClick={() => setEditingId(null)} disabled={busy} aria-label="Отменить"><X /></button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => startEditing(client)} disabled={busy} aria-label="Редактировать"><Pencil /></button>
                          <button type="button" className="is-danger" onClick={() => setDeleting(client)} disabled={busy} aria-label="Удалить"><Trash2 /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Клиентов пока нет" text="Добавьте первого клиента через форму выше." />
        )}
      </Card>

      {deleting && (
        <ConfirmDialog
          title="Удалить клиента?"
          message={`Клиент «${deleting.name}» будет удалён из массива Backend.`}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void deleteClient()}
        />
      )}
    </div>
  );
}
