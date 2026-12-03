import { type CSSProperties, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarCheck2, ClipboardCheck, UsersRound } from 'lucide-react';
import { useCrmStore } from '../CrmStore';
import { requestSourceLabels, requestStatusLabels } from '../mockData';
import type { RequestSource, RequestStatus } from '../types';
import { Card, PageHeading } from '../components/ui';

export function ReportsPage() {
  const { requests, patients, appointments } = useCrmStore();
  const [period, setPeriod] = useState('30');
  const reportData = useMemo(() => {
    const timestamps = [
      ...requests.map((item) => new Date(item.createdAt).getTime()),
      ...patients.map((item) => new Date(item.createdAt).getTime()),
      ...appointments.map((item) => new Date(item.startAt).getTime()),
    ].filter(Number.isFinite);
    const reportEnd = timestamps.length ? Math.max(...timestamps) : Date.now();
    const reportStart = reportEnd - Number(period) * 24 * 60 * 60_000;
    const inRange = (value: string) => {
      const time = new Date(value).getTime();
      return time >= reportStart && time <= reportEnd;
    };
    return {
      requests: requests.filter((item) => inRange(item.createdAt)),
      patients: patients.filter((item) => inRange(item.createdAt)),
      appointments: appointments.filter((item) => inRange(item.startAt)),
    };
  }, [appointments, patients, period, requests]);
  const completed = reportData.appointments.filter((item) => item.status === 'completed').length;
  const noShows = reportData.appointments.filter((item) => item.status === 'no-show').length;
  const conversion = reportData.requests.length ? Math.round(reportData.requests.filter((item) => ['booked', 'confirmed', 'arrived', 'completed'].includes(item.status)).length / reportData.requests.length * 100) : 0;
  const sources = useMemo(() => Object.keys(requestSourceLabels).map((source) => ({ source: source as RequestSource, value: reportData.requests.filter((item) => item.source === source).length })).sort((a, b) => b.value - a.value), [reportData.requests]);
  const statuses = useMemo(() => Object.keys(requestStatusLabels).map((status) => ({ status: status as RequestStatus, value: reportData.requests.filter((item) => item.status === status).length })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value).slice(0, 6), [reportData.requests]);
  const maxSource = Math.max(1, ...sources.map((item) => item.value));

  return <div className="crm-page">
    <PageHeading title="Отчёты" subtitle="Ключевые показатели работы клиники" action={<label className="crm-period-select"><span>Период</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="7">7 дней</option><option value="30">30 дней</option><option value="90">90 дней</option></select></label>} />
    <div className="crm-report-kpis">
      <Card><span className="crm-report-icon crm-report-icon--violet"><ClipboardCheck /></span><div><small>Всего заявок</small><strong>{reportData.requests.length}</strong><p><ArrowUpRight /> за {period} дней</p></div></Card>
      <Card><span className="crm-report-icon crm-report-icon--green"><UsersRound /></span><div><small>Новые пациенты</small><strong>{reportData.patients.length}</strong><p><ArrowUpRight /> за выбранный период</p></div></Card>
      <Card><span className="crm-report-icon crm-report-icon--blue"><CalendarCheck2 /></span><div><small>Состоялось визитов</small><strong>{completed}</strong><p>Неявок: {noShows}</p></div></Card>
    </div>
    <div className="crm-reports-grid">
      <Card className="crm-report-chart"><div className="crm-card-heading"><div><h3>Источники заявок</h3><p>Откуда пациенты узнают о клинике</p></div></div><div className="crm-horizontal-chart">{sources.map((item) => <div key={item.source}><span>{requestSourceLabels[item.source]}</span><i><b style={{ width: `${item.value / maxSource * 100}%` }} /></i><strong>{item.value}</strong></div>)}</div></Card>
      <Card className="crm-report-donut"><div className="crm-card-heading"><div><h3>Конверсия</h3><p>Из обращения в запись</p></div></div><div className="crm-donut crm-donut--large" style={{ '--donut-value': `${conversion * 3.6}deg` } as CSSProperties}><div><strong>{conversion}%</strong><span>записано</span></div></div></Card>
    </div>
    <Card className="crm-status-report"><div className="crm-card-heading"><div><h3>Статусы заявок</h3><p>Распределение текущей воронки</p></div></div><div className="crm-status-report__grid">{statuses.map((item) => <div key={item.status}><span>{requestStatusLabels[item.status]}</span><strong>{item.value}</strong><i><b style={{ width: `${item.value / Math.max(1, reportData.requests.length) * 100}%` }} /></i></div>)}</div></Card>
  </div>;
}
