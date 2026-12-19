import { type CSSProperties, useMemo, useState } from 'react';
import { CalendarCheck2, ChevronDown, ClipboardPlus, Stethoscope, TrendingDown, TrendingUp, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../CrmStore';
import { appointmentStatusLabels } from '../mockData';
import { Card, StatusBadge } from '../components/ui';

const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];


function KpiItem({
  label,
  value,
  change,
  period,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  change: string;
  period: string;
  tone: 'green' | 'blue' | 'pink';
  icon: typeof ClipboardPlus;
}) {
  const negative = change.startsWith('-');
  return (
    <article className="crm-kpi-item">
      <span className={`crm-kpi-icon crm-kpi-icon--${tone}`}><Icon /></span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        {change && <p className={negative ? 'is-negative' : 'is-positive'}>
          {negative ? <TrendingDown /> : <TrendingUp />}
          <b>{change.replace('-', '')}</b> {period}
        </p>}
      </div>
    </article>
  );
}

export function DashboardPage() {
  const { requests, patients, appointments, services, users, tasks } = useCrmStore();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('Квартал');
  const [activeMonth, setActiveMonth] = useState(2);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const count = period === 'Квартал' ? 3 : period === 'Полугодие' ? 6 : 12;
  const dates = Array.from({ length: count }, (_, i) => new Date(now.getFullYear(), now.getMonth() - count + 1 + i, 1));
  const series = {
    labels: dates.map(date => months[date.getMonth()]),
    values: dates.map(date => requests.filter(item => {
      const created = new Date(item.createdAt);
      return created.getMonth() === date.getMonth() && created.getFullYear() === date.getFullYear();
    }).length),
  };

  const newRequests = requests.filter((item) => item.status === 'new').length;
  const todayAppointments = appointments.filter((item) => item.startAt.startsWith(today)).length;
  const completed = appointments.filter((item) => item.status === 'completed').length;
  const conversion = requests.length ? Math.round(requests.filter((item) => ['booked', 'confirmed', 'arrived', 'completed'].includes(item.status)).length / requests.length * 100) : 0;
  const overdue = tasks.filter((item) => item.status !== 'completed' && new Date(item.dueAt) < new Date()).length;

  const rows = useMemo(() => appointments.filter(row => new Date(row.startAt).getTime() >= Date.now() && ['scheduled','confirmed'].includes(row.status))
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 4), [appointments]);

  return (
    <div className="crm-dashboard-page">
      <Card className="crm-kpi-card">
        <KpiItem label="Новые заявки" value={String(newRequests)} change="" period="" tone="green" icon={ClipboardPlus} />
        <KpiItem label="Записи сегодня" value={String(todayAppointments)} change="" period="" tone="blue" icon={CalendarCheck2} />
        <KpiItem label="Завершено" value={String(completed)} change="" period="" tone="pink" icon={Stethoscope} />
      </Card>

      <div className="crm-dashboard-grid">
        <Card className="crm-overview-card">
          <div className="crm-card-heading">
            <div><h3>Обзор</h3><p>Заявки по месяцам</p></div>
            <label className="crm-select-control">
              <select aria-label="Период графика" value={period} onChange={(event) => { setPeriod(event.target.value); setActiveMonth(0); }}>
                <option>Квартал</option><option>Полугодие</option><option>Год</option>
              </select>
              <ChevronDown />
            </label>
          </div>
          <div className="crm-bar-chart" aria-label={`График заявок, период: ${period}`}>
            {series.values.map((value, index) => (
              <button
                type="button"
                key={series.labels[index]}
                className={index === activeMonth ? 'is-active' : ''}
                onClick={() => setActiveMonth(index)}
                aria-label={`${series.labels[index]}: ${value} заявок`}
              >
                <span className="crm-chart-tooltip">{value} заявок</span>
                <i style={{ height: `${100 * value / Math.max(1, ...series.values)}%` }} />
                <small>{series.labels[index]}</small>
              </button>
            ))}
          </div>
        </Card>

        <Card className="crm-customers-card">
          <div className="crm-card-heading"><div><h3>Пациенты</h3><p>Доля записанных заявок</p></div></div>
          <div className="crm-donut-wrap">
            <div className="crm-donut" style={{ '--donut-value': `${conversion * 3.6}deg` } as CSSProperties}>
              <div><strong>{conversion}%</strong><span>Конверсия<br />в запись</span></div>
            </div>
          </div>
          <button type="button" className="crm-link-button" onClick={() => navigate('/reports')}><UsersRound />Открыть отчёт</button>
        </Card>
      </div>

      <Card className="crm-dashboard-table-card">
        <div className="crm-table-card-toolbar">
          <div><h3>Ближайшие записи</h3><p>{overdue ? `Просроченных задач: ${overdue}` : 'Все задачи выполняются вовремя'}</p></div>
          <div className="crm-toolbar-controls">
            <button type="button" className="crm-filter-button" onClick={() => navigate('/schedule')}>30 дней <ChevronDown /></button>
          </div>
        </div>
        <div className="crm-dashboard-table" role="table" aria-label="Ближайшие записи">
          <div className="crm-dashboard-table__head" role="row">
            <span>Пациент и услуга</span><span>Врач</span><span>Дата</span><span>Статус</span>
          </div>
          {rows.map((appointment) => {
            const patient = patients.find((item) => item.id === appointment.patientId);
            const service = services.find((item) => item.id === appointment.serviceId);
            const doctor = users.find((item) => item.id === appointment.doctorId);
            const date = new Date(appointment.startAt);
            return (
              <button type="button" className="crm-dashboard-table__row" role="row" key={appointment.id} onClick={() => navigate('/schedule')}>
                <span className="crm-patient-service"><span><strong>{patient?.fullName}</strong><small>{service?.name}</small></span></span>
                <span>{doctor?.fullName ?? 'Не назначен'}</span>
                <span>{date.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}<strong>{date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</strong></span>
                <span><StatusBadge status={appointmentStatusLabels[appointment.status]} /></span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
