import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  CloudSun, CalendarDays, FlaskConical, Bug, FileUp,
  LogOut, LayoutDashboard, UserCircle, Menu, X,
  Bot, Bell, Sprout, Video,
} from 'lucide-react';
import { Logo } from './ui';
import LanguageSelector from './LanguageSelector';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/lib/i18n';

const LINKS = [
  { to: '/', key: 'navHome' },
  { to: '/weather', key: 'navWeather' },
  { to: '/season-crop', key: 'navSeason' },
  { to: '/fertilizer', key: 'navFertilizer' },
  { to: '/disease', key: 'navDisease' },
  { to: '/report', key: 'navReport' },
  { to: '/video-gallery', key: 'navVideoGallery' },
] as const;

const ICONS = [null, CloudSun, CalendarDays, FlaskConical, Bug, FileUp, Video];

export default function Header() {
  const { user, profile, signOut } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setShowNotifications(false);
  }, [location.pathname]);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-primary-50 text-primary-900' : 'text-ink/80 hover:text-primary-900 hover:bg-primary-50/60'
    }`;

  const openAi = () => {
    window.dispatchEvent(new CustomEvent('open-ai-chat'));
  };

  return (
    <header className={`sticky top-0 z-40 border-b transition-all duration-300 ${
      scrolled ? 'bg-white/95 backdrop-blur shadow-sm border-gray-100' : 'bg-white border-transparent'
    }`}>
      <div className="container-page">
        <div className="flex items-center justify-between h-16 lg:h-[72px]">
          <Logo />

          {/* notranslate keeps the browser translator from rewriting these
              labels: the words are already in the chosen language. */}
          <nav className="hidden xl:flex items-center gap-1 notranslate" aria-label="Main navigation" translate="no">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={navClass} end={l.to === '/'}>
                {t(l.key)}
              </NavLink>
            ))}
            <button onClick={openAi} className="px-3 py-2 rounded-lg text-sm font-medium text-ink/80 hover:text-primary-900 hover:bg-primary-50/60 transition-colors inline-flex items-center gap-1.5">
              <Bot className="w-4 h-4" /> AI Assistant
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <LanguageSelector />
            <div className="relative">
              <button
                onClick={() => setShowNotifications((v) => !v)}
                aria-label="Notifications"
                className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-ink/70 hover:text-primary-900 hover:bg-primary-50 transition-colors"
              >
                <Bell className="w-4 h-4" />
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white shadow-card-hover border border-gray-100 p-4 z-50">
                  <div className="text-sm font-semibold text-ink mb-2">Notifications</div>
                  <p className="text-xs text-muted">No new notifications right now. Your crop reports and alerts will appear here.</p>
                </div>
              )}
            </div>
            {profile ? (
              <>
                <Link to="/dashboard" className="btn-outline !px-4 !py-2 text-xs">
                  <LayoutDashboard className="w-4 h-4" /> {t('dashboard')}
                </Link>
                <Link
                  to="/account"
                  title="Open my account"
                  className="flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-ink hover:bg-primary-50 transition-colors"
                >
                  <UserCircle className="w-6 h-6 text-primary-700 shrink-0" />
                  <span className="flex flex-col leading-tight min-w-0">
                    <span className="max-w-[140px] truncate font-semibold">
                      {profile.full_name || 'User'}
                    </span>
                    <span className="max-w-[160px] truncate text-xs text-muted">
                      {user?.email || ''}
                    </span>
                  </span>
                </Link>
                <button onClick={signOut} className="btn-ghost !bg-primary-900 !text-white !px-4 !py-2 text-xs hover:!bg-primary-800">
                  <LogOut className="w-4 h-4" /> {t('logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-outline !px-4 !py-2 text-xs">{t('login')}</Link>
                <Link to="/register" className="btn-primary !px-4 !py-2 text-xs">{t('register')}</Link>
              </>
            )}
          </div>

          <button
            className="md:hidden p-2 rounded-lg text-ink hover:bg-primary-50"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white shadow-lg">
          <nav className="container-page py-4 flex flex-col gap-1 notranslate" aria-label="Mobile navigation" translate="no">
            {LINKS.map((l, i) => {
              const Icon = ICONS[i];
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      isActive ? 'bg-primary-50 text-primary-900' : 'text-ink/80'
                    }`
                  }
                >
                  {Icon && <Icon className="w-5 h-5 text-primary-600" />}
                  {t(l.key)}
                </NavLink>
              );
            })}
            <button onClick={openAi} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-ink/80">
              <Bot className="w-5 h-5 text-primary-600" /> AI Assistant
            </button>
            <div className="mt-2">
              <LanguageSelector className="w-full" />
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 flex flex-col gap-2">
              {profile ? (
                <>
                  <Link to="/account" className="px-3 py-2 rounded-xl hover:bg-primary-50">
                    <span className="block text-base font-semibold text-ink">
                      {profile.full_name || 'User'}
                    </span>
                    <span className="block text-sm text-muted break-all">
                      {user?.email || ''}
                    </span>
                  </Link>
                  <Link to="/dashboard" className="btn-outline">
                    <LayoutDashboard className="w-4 h-4" /> {t('dashboard')}
                  </Link>
                  <button onClick={signOut} className="btn-primary">
                    <LogOut className="w-4 h-4" /> {t('logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-outline">{t('login')}</Link>
                  <Link to="/register" className="btn-primary">{t('register')}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}