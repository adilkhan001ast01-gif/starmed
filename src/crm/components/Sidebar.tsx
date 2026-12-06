import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Server,
  Stethoscope,
  UsersRound,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

const items = [
  { to: '/dashboard', label: 'Главная', icon: LayoutDashboard },
  { to: '/requests', label: 'Заявки', icon: ClipboardList },
  { to: '/patients', label: 'Пациенты', icon: UsersRound },
  { to: '/api-clients', label: 'Клиенты API', icon: Server },
  { to: '/schedule', label: 'Расписание', icon: CalendarDays },
  { to: '/tasks', label: 'Задачи', icon: CircleHelp },
  { to: '/reports', label: 'Отчёты', icon: BarChart3 },
];

export function Sidebar({
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onMobileClose: () => void;
}) {
  const navigate = useNavigate();
  return (
    <>
      <aside className={`crm-sidebar${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
        <div className="crm-brand-row">
          <NavLink to="/dashboard" className="crm-brand" aria-label="STARMED CRM">
            <span className="crm-brand__icon"><Stethoscope /></span>
            {!collapsed && <span className="crm-brand__text">STARMED <small>CRM</small></span>}
          </NavLink>
          <button type="button" className="crm-sidebar-mobile-close" onClick={onMobileClose} aria-label="Закрыть меню"><X /></button>
        </div>

        <nav className="crm-sidebar-nav" aria-label="Основная навигация">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              onClick={onMobileClose}
              className={({ isActive }) => `crm-nav-item${isActive ? ' is-active' : ''}`}
            >
              <Icon />
              {!collapsed && <span>{label}</span>}
              {!collapsed && to !== '/dashboard' && <ChevronRight className="crm-nav-chevron" />}
            </NavLink>
          ))}
        </nav>

        <div className="crm-sidebar-spacer" />

        {!collapsed && (
          <section className="crm-upgrade-card">
            <p>Автоматические напоминания пациентам</p>
            <button type="button" onClick={() => navigate('/settings')}>Настроить</button>
          </section>
        )}

        <div className="crm-profile">
          <span className="crm-profile-avatar" aria-hidden="true">АС</span>
          {!collapsed && <span><strong>Айгерим</strong><small>Администратор</small></span>}
          {!collapsed && <ChevronDown />}
        </div>

        <button
          type="button"
          className="crm-collapse-button"
          onClick={onCollapse}
          aria-label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
          title={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
      </aside>
      {mobileOpen && <button type="button" className="crm-sidebar-overlay" onClick={onMobileClose} aria-label="Закрыть меню" />}
    </>
  );
}

export function SettingsLink() {
  return <NavLink to="/settings" className="crm-settings-link"><Settings />Настройки</NavLink>;
}
