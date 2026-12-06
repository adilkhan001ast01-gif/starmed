import { Bell, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export function CrmLayout() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1180 && window.innerWidth >= 760);
  const [mobileOpen, setMobileOpen] = useState(false);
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
