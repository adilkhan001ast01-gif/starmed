import { Bell, Menu, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Здравствуйте, Айгерим 👋🏼',
  '/requests': 'Заявки пациентов',
  '/patients': 'Пациенты',
  '/schedule': 'Расписание',
  '/tasks': 'Задачи команды',
  '/reports': 'Отчёты',
  '/settings': 'Настройки CRM',
};

export function CrmLayout() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1180 && window.innerWidth >= 760);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  useEffect(() => {
    const syncLayout = () => {
      if (window.innerWidth <= 760) {
        setCollapsed(false);
        return;
      }
      setCollapsed(window.innerWidth < 1180);
      setMobileOpen(false);
    };
    window.addEventListener('resize', syncLayout);
    return () => window.removeEventListener('resize', syncLayout);
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = globalSearch.trim();
    if (query) navigate(`/patients?search=${encodeURIComponent(query)}`);
    setSearchOpen(false);
  };

  return (
    <div className={`crm-root${collapsed ? ' crm-root--collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapse={() => setCollapsed((value) => !value)}
        onMobileClose={() => setMobileOpen(false)}
      />
      <main className="crm-main">
        <div className="crm-workspace">
          <header className="crm-topbar">
            <div className="crm-topbar__title-wrap">
              <button type="button" className="crm-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Открыть меню"><Menu /></button>
              <h2>{pageTitles[location.pathname] ?? 'STARMED CRM'}</h2>
            </div>
            <div className="crm-topbar__actions">
              <form className={`crm-global-search${searchOpen ? ' is-open' : ''}`} onSubmit={submitSearch}>
                <button type={globalSearch.trim() ? 'submit' : 'button'} onClick={() => setSearchOpen(true)} aria-label={searchOpen ? 'Выполнить поиск' : 'Открыть поиск'}><Search aria-hidden="true" /></button>
                <input aria-label="Глобальный поиск" value={globalSearch} onFocus={() => setSearchOpen(true)} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Поиск" />
              </form>
              <button type="button" className="crm-notification-button" aria-label="Уведомления" onClick={() => navigate('/tasks')}>
                <Bell />
                <span>3</span>
              </button>
            </div>
          </header>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
