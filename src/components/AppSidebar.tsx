import { useState } from 'react';
import { LogOut, type LucideIcon } from 'lucide-react';
import NotificationCenter from '../NotificationCenter';

export type SidebarNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  active: boolean;
  onSelect: () => void;
};

type AppSidebarProps = {
  items: SidebarNavItem[];
  onBrandClick: () => void;
  brandAriaLabel?: string;
  showNotifications?: boolean;
  onLogout?: () => void;
};

export default function AppSidebar({
  items,
  onBrandClick,
  brandAriaLabel = 'NHB Education - tổng quan',
  showNotifications = true,
  onLogout,
}: AppSidebarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <aside
      className={`tutor-sidebar${notificationsOpen ? ' is-notifications-open' : ''}`}
      aria-label="Thanh bên điều hướng"
      onMouseLeave={(event) => {
        if (notificationsOpen) return;
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          event.currentTarget.contains(active) &&
          !active.matches(':focus-visible')
        ) {
          active.blur();
        }
      }}
    >
      <div className="tutor-sidebar-panel">
        <button
          type="button"
          className="tutor-sidebar-brand"
          aria-label={brandAriaLabel}
          title="NHB Education"
          onClick={onBrandClick}
        >
          <span className="tutor-sidebar-icon">
            <span className="tutor-logo-mark">
              <img src="/logos/logo.png" alt="NHB Education" className="tutor-logo-img" />
            </span>
          </span>
          <span className="tutor-sidebar-label tutor-logo-text">NHB Education</span>
        </button>

        <nav className="tutor-sidebar-nav" aria-label="Điều hướng chính">
          {items.map(({ id, label, icon: Icon, badge, active, onSelect }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={onSelect}
              className={`tutor-sidebar-link${active ? ' active' : ''}`}
            >
              <span className="tutor-sidebar-icon">
                <Icon size={22} aria-hidden="true" />
                {badge && badge > 0 ? (
                  <span className="tutor-sidebar-badge">{badge}</span>
                ) : null}
              </span>
              <span className="tutor-sidebar-label">{label}</span>
            </button>
          ))}
        </nav>

        {(showNotifications || onLogout) && (
          <div className="tutor-sidebar-bottom">
            {showNotifications && (
              <div className="tutor-sidebar-notifications">
                <NotificationCenter
                  showSidebarLabel
                  onOpenChange={setNotificationsOpen}
                />
              </div>
            )}
            {onLogout && (
              <button
                type="button"
                className="tutor-sidebar-link tutor-sidebar-logout"
                title="Đăng xuất"
                aria-label="Đăng xuất"
                onClick={onLogout}
              >
                <span className="tutor-sidebar-icon">
                  <LogOut size={22} aria-hidden="true" />
                </span>
                <span className="tutor-sidebar-label">Đăng xuất</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
