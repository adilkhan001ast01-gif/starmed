import { BellRing, Check, Database, ShieldCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useCrmStore } from '../CrmStore';
import { serviceCategoryLabels } from '../mockData';
import { Card, PageHeading, StatusBadge } from '../components/ui';

export function SettingsPage() {
  const { services, users, updateService } = useCrmStore();
  const [reminders, setReminders] = useState(true);
  const [saved, setSaved] = useState(false);
  const save = () => { setSaved(true); window.setTimeout(() => setSaved(false), 1800); };
  return <div className="crm-page">
    <PageHeading title="Настройки" subtitle="Пользователи, услуги и рабочие параметры MVP" action={<button type="button" className="crm-button crm-button--primary" onClick={save}>{saved ? <Check /> : null}{saved ? 'Сохранено' : 'Сохранить'}</button>} />
    <div className="crm-settings-grid">
      <Card className="crm-settings-card"><header><span><UsersRound /></span><div><h3>Пользователи</h3><p>Роли сотрудников в демонстрационной CRM</p></div></header><div className="crm-settings-users">{users.map((user) => <div key={user.id}><i>{user.initials}</i><span><strong>{user.fullName}</strong><small>{user.specialization ?? user.role}</small></span><StatusBadge status="Активен" /></div>)}</div></Card>
      <Card className="crm-settings-card"><header><span><BellRing /></span><div><h3>Уведомления</h3><p>Локальная настройка интерфейса</p></div></header><label className="crm-setting-row"><span><strong>Напоминания о визите</strong><small>За 24 часа до приёма</small></span><input type="checkbox" checked={reminders} onChange={(event) => setReminders(event.target.checked)} /></label><label className="crm-setting-row"><span><strong>Просроченные задачи</strong><small>Показывать в верхнем меню</small></span><input type="checkbox" defaultChecked /></label></Card>
      <Card className="crm-settings-card crm-settings-card--wide"><header><span><Database /></span><div><h3>Услуги STARMED</h3><p>Включайте и отключайте услуги, доступные при записи</p></div></header><div className="crm-services-settings">{services.map((service) => <div key={service.id}><img src={service.imageUrl || `/crm-assets/service-${services.indexOf(service) % 4 + 1}.jpeg`} alt="" /><span><strong>{service.name}</strong><small>{serviceCategoryLabels[service.category]} · {service.durationMinutes} мин{service.price ? ` · ${service.price.toLocaleString('ru-RU')} ₸` : ''}</small></span><label><input type="checkbox" checked={service.isActive} onChange={(event) => updateService({ ...service, isActive: event.target.checked })} /><i /></label></div>)}</div></Card>
      <Card className="crm-security-note"><ShieldCheck /><div><h3>Безопасность данных</h3><p>Это только Frontend-прототип. Все изменения хранятся в React State и сбрасываются после обновления страницы. Реальные персональные данные и медицинские сведения сюда вводить нельзя.</p></div></Card>
    </div>
  </div>;
}
