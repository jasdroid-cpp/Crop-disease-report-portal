import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  CloudSun, CalendarDays, FlaskConical, Bug, FileUp,
  LogOut, LayoutDashboard, UserCircle, X,
  Bell, Home as HomeIcon, PanelLeftClose, PanelLeftOpen,
  LogIn, UserPlus,
} from 'lucide-react';
import { Logo } from './ui';
import LanguageSelector from './LanguageSelector';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/lib/i18n';

const LINKS = [
  { to: '/', key: 'navHome', icon: HomeIcon },
  { to: '/weather', key: 'navWeather', icon: CloudSun },
  { to: '/season-crop', key: 'navSeason', icon: CalendarDays },
  { to: '/fertilizer', key: 'navFertilizer', icon: FlaskConical },
  { to: '/disease', key: 'navDisease', icon: Bug },
  { to: '/report', key: 'navReport', icon: FileUp },
] as const;

interface SidebarProps {
  collapsed: boolean;
  isMobile: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export default function Sidebar({
  collapsed,
  isMobile,
  onClose,
  onToggleCollapse,
}: SidebarProps) {
  const { user, profile, signOut } = useAuth();
  const { t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setShowNotifications(false);
  }, [location.pathname]);

  const compact = collapsed && !isMobile;

  const iconButton =
    'w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 hover:bg-primary-50 hover:text-primary-900';

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Logo and collapse control */}
      <div
        className={`flex items-center border-b border-gray-100 shrink-0 ${
          compact ? 'flex-col gap-2 px-2 py-4' : 'justify-between gap-2 px-5 py-5'
        }`}
      >
        <Logo compact={compact} />
        {isMobile ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-9 h-9 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center text-ink/70 hover:text-primary-900 hover:bg-primary-50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="w-9 h-9 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center text-ink/70 hover:text-primary-900 hover:bg-primary-50 hover:border-primary-200 transition-all duration-200"
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-5 notranslate" translate="no">
        {!compact && (
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Menu
          </p>
        )}
        <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
          {LINKS.map((l) => {
            const Icon = l.icon;
            return (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                title={compact ? t(l.key) : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
                    compact ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5 hover:translate-x-0.5'
                  } ${
                    isActive
                      ? 'bg-primary-900 text-white shadow-sm'
                      : 'text-ink/80 hover:bg-primary-50 hover:text-primary-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors duration-200 ${
                        isActive ? 'text-accent-400' : 'text-primary-600 group-hover:text-primary-800'
                      }`}
                    />
                    {!compact && <span className="truncate">{t(l.key)}</span>}
                    {!compact && isActive && (
                      <span className="ml-auto w-2 h-2 rounded-full bg-accent-400" aria-hidden="true" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom controls: language, notifications, account */}
      <div
        className={`shrink-0 border-t border-gray-100 notranslate ${
          compact ? 'px-2 py-4 flex flex-col items-center gap-2' : 'px-3 py-4 space-y-3'
        }`}
        translate="no"
      >
        {compact ? (
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((v) => !v)}
                aria-label="Notifications"
                title="Notifications"
                className={iconButton + ' border border-gray-200 text-ink/70'}
              >
                <Bell className="w-5 h-5" />
              </button>
              {showNotifications && (
                <div className="absolute left-0 bottom-full mb-2 w-64 rounded-xl bg-white shadow-card-hover border border-gray-100 p-4 z-50">
                  <div className="text-sm font-semibold text-ink mb-2">Notifications</div>
                  <p className="text-xs text-muted">
                    No new notifications right now. Your crop reports and alerts will appear here.
                  </p>
                </div>
              )}
            </div>

            {profile ? (
              <>
                <Link
                  to="/account"
                  title={profile.full_name || 'Open my account'}
                  aria-label="Open my account"
                  className={iconButton + ' text-primary-700'}
                >
                  <UserCircle className="w-6 h-6" />
                </Link>
                <Link
                  to="/dashboard"
                  title={t('dashboard')}
                  aria-label={t('dashboard')}
                  className={iconButton + ' text-primary-700'}
                >
                  <LayoutDashboard className="w-5 h-5" />
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  title={t('logout')}
                  aria-label={t('logout')}
                  className={iconButton + ' text-primary-700'}
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  title={t('login')}
                  aria-label={t('login')}
                  className={iconButton + ' border border-gray-200 text-primary-900'}
                >
                  <LogIn className="w-5 h-5" />
                </Link>
                <Link
                  to="/register"
                  title={t('register')}
                  aria-label={t('register')}
                  className={iconButton + ' bg-primary-900 text-white hover:bg-primary-800 hover:text-white'}
                >
                  <UserPlus className="w-5 h-5" />
                </Link>
              </>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <LanguageSelector className="min-w-0 flex-1 [&_select]:w-full [&_select]:!max-w-none" />
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowNotifications((v) => !v)}
                  aria-label="Notifications"
                  className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-ink/70 hover:text-primary-900 hover:bg-primary-50 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                </button>
                {showNotifications && (
                  <div className="absolute right-0 bottom-full mb-2 w-72 rounded-xl bg-white shadow-card-hover border border-gray-100 p-4 z-50">
                    <div className="text-sm font-semibold text-ink mb-2">Notifications</div>
                    <p className="text-xs text-muted">
                      No new notifications right now. Your crop reports and alerts will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {profile ? (
              <div className="space-y-2">
                <Link
                  to="/account"
                  title="Open my account"
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-primary-50/60 px-3 py-2.5 hover:bg-primary-50 transition-colors"
                >
                  <UserCircle className="w-7 h-7 text-primary-700 shrink-0" />
                  <span className="flex flex-col leading-tight min-w-0">
                    <span className="truncate text-sm font-semibold text-ink">
                      {profile.full_name || 'User'}
                    </span>
                    <span className="truncate text-xs text-muted">
                      {user?.email || ''}
                    </span>
                  </span>
                </Link>
                <Link to="/dashboard" className="btn-outline w-full !py-2 text-xs">
                  <LayoutDashboard className="w-4 h-4" /> {t('dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="btn-primary w-full !py-2 text-xs"
                >
                  <LogOut className="w-4 h-4" /> {t('logout')}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to="/login" className="btn-outline w-full !py-2 text-xs">
                  {t('login')}
                </Link>
                <Link to="/register" className="btn-primary w-full !py-2 text-xs">
                  {t('register')}
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
