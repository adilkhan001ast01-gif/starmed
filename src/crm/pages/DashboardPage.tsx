import { type CSSProperties, useMemo, useState } from 'react';
import { CalendarCheck2, ChevronDown, ClipboardPlus, Stethoscope, TrendingDown, TrendingUp, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCrmStore } from '../CrmStore';
import { appointmentStatusLabels } from '../mockData';
import { Card, SearchInput, StatusBadge } from '../components/ui';

const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
const monthlyValues = [42, 56, 72, 51, 34, 51, 58, 86, 74, 62, 42, 68];
const chartSeries = {
  'Квартал': { labels: months, values: monthlyValues },
  'Полугодие': { labels: months.slice(6), values: monthlyValues.slice(6) },
  'Год': { labels: months, values: [35, 49, 61, 47, 56, 64, 59, 72, 78, 69, 75, 82] },
} as const;
const serviceImages = ['/crm-assets/service-1.jpeg', '/crm-assets/service-3.jpeg', '/crm-assets/service-4.jpeg', '/crm-assets/service-2.jpeg'];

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
        <p className={negative ? 'is-negative' : 'is-positive'}>
          {negative ? <TrendingDown /> : <TrendingUp />}
          <b>{change.replace('-', '')}</b> {period}
        </p>
      </div>
    </article>
  );
}

export function DashboardPage() {
  const { requests, patients, appointments, services, users, tasks } = useCrmStore();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('Квартал');
  const [activeMonth, setActiveMonth] = useState(7);
  const [search, setSearch] = useState('');
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const series = chartSeries[period as keyof typeof chartSeries];

  const newRequests = requests.filter((item) => item.status === 'new').length;
  const todayAppointments = appointments.filter((item) => item.startAt.startsWith(today)).length;
  const completed = appointments.filter((item) => item.status === 'completed').length;
  const conversion = requests.length ? Math.round(requests.filter((item) => ['booked', 'confirmed', 'arrived', 'completed'].includes(item.status)).length / requests.length * 100) : 0;
  const overdue = tasks.filter((item) => item.status !== 'completed' && new Date(item.dueAt) < new Date()).length;

  const rows = useMemo(() => appointments
    .filter((appointment) => {
      const patient = patients.find((item) => item.id === appointment.patientId);
      const service = services.find((item) => item.id === appointment.serviceId);
      return `${patient?.fullName} ${service?.name}`.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 4), [appointments, patients, search, services]);

  return (
    <div className="crm-dashboard-page">
      <Card className="crm-kpi-card">
        <KpiItem label="Новые заявки" value={String(newRequests)} change="+37.8%" period="за месяц" tone="green" icon={ClipboardPlus} />
        <KpiItem label="Записи сегодня" value={String(todayAppointments)} change="-2%" period="к плану" tone="blue" icon={CalendarCheck2} />
        <KpiItem label="Завершено" value={String(completed)} change="+11%" period="за неделю" tone="pink" icon={Stethoscope} />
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
                <span className="crm-chart-tooltip">↗ {value}%</span>
                <i style={{ height: `${value}%` }} />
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
            <SearchInput value={search} onChange={setSearch} />
            <button type="button" className="crm-filter-button" onClick={() => navigate('/schedule')}>30 дней <ChevronDown /></button>
          </div>
        </div>
        <div className="crm-dashboard-table" role="table" aria-label="Ближайшие записи">
          <div className="crm-dashboard-table__head" role="row">
            <span>Пациент и услуга</span><span>Врач</span><span>Дата</span><span>Статус</span>
          </div>
          {rows.map((appointment, index) => {
            const patient = patients.find((item) => item.id === appointment.patientId);
            const service = services.find((item) => item.id === appointment.serviceId);
            const doctor = users.find((item) => item.id === appointment.doctorId);
            const date = new Date(appointment.startAt);
            return (
              <button type="button" className="crm-dashboard-table__row" role="row" key={appointment.id} onClick={() => navigate('/schedule')}>
                <span className="crm-patient-service"><img src={serviceImages[index % serviceImages.length]} alt="" /><span><strong>{patient?.fullName}</strong><small>{service?.name}</small></span></span>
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
