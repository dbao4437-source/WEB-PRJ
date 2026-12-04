import { useState } from 'react';
import type { ComponentType } from 'react';
import { LogOut } from 'lucide-react';
import NotificationCenter from '../NotificationCenter';

export type SidebarNavItem = {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  badge?: number;
};

type AppSidebarProps = {
  items: SidebarNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onLogoClick: () => void;
  onLogout: () => void;
  navAriaLabel?: string;
};

export default function AppSidebar({
  items,
  activeTab,
  onSelectTab,
  onLogoClick,
  onLogout,
  navAriaLabel = 'Điều hướng chính',
}: AppSidebarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <aside className={`tutor-sidebar${notificationsOpen ? ' is-expanded' : ''}`}>
      <div className="tutor-sidebar-panel">
        <button
          type="button"
          className="tutor-sidebar-brand"
          title="TutorCenter - tổng quan"
          aria-label="TutorCenter - tổng quan"
          onClick={onLogoClick}
        >
          <span className="tutor-sidebar-icon">
            <span className="tutor-logo-mark">T</span>
          </span>
          <span className="tutor-sidebar-label tutor-sidebar-brand-label">TutorCenter</span>
        </button>

        <nav className="tutor-sidebar-nav" aria-label={navAriaLabel}>
          {items.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`tutor-sidebar-link${activeTab === id ? ' active' : ''}`}
            >
              <span className="tutor-sidebar-icon">
                <Icon size={22} />
                {badge !== undefined && badge > 0 && (
                  <span className="tutor-sidebar-badge">{badge}</span>
                )}
              </span>
              <span className="tutor-sidebar-label">{label}</span>
            </button>
          ))}
        </nav>

        <div className="tutor-sidebar-bottom">
          <div className="tutor-sidebar-notifications">
            <NotificationCenter showLabel onOpenChange={setNotificationsOpen} />
          </div>
          <button
            type="button"
            className="tutor-sidebar-link tutor-sidebar-logout"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            onClick={onLogout}
          >
            <span className="tutor-sidebar-icon">
              <LogOut size={22} />
            </span>
            <span className="tutor-sidebar-label">Đăng xuất</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
