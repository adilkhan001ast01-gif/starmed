import { Bell, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useCrmStore } from '../CrmStore';
import { hasAccessKey } from '../api/http';
import { Sidebar } from './Sidebar';

export function CrmLayout() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1180 && window.innerWidth >= 760);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { tasks } = useCrmStore();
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
            <button type="button" className="crm-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Открыть меню"><Menu /></button>
            <div className="crm-topbar__actions">
              {hasAccessKey() && <button className="crm-button crm-button--ghost" onClick={() => window.location.reload()}>Выйти</button>}
              <button type="button" className="crm-notification-button" aria-label="Уведомления" onClick={() => navigate('/tasks')}>
                <Bell />
                <span>{tasks.filter(item => item.status === 'new').length}</span>
              </button>
            </div>
          </header>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
