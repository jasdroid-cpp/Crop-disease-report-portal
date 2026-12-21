import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Logo } from './ui';
import Sidebar from './Sidebar';

interface HeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Header({ collapsed, onToggleCollapse }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile / tablet top bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="flex items-center justify-between gap-3 h-16 px-4">
          <Logo />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            className="p-2 rounded-lg text-ink hover:bg-primary-50 hover:text-primary-900 transition-colors shrink-0"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Desktop fixed sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-white border-r border-gray-100 shadow-sm transition-[width] duration-300 ease-out ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        <Sidebar
          collapsed={collapsed}
          isMobile={false}
          onClose={() => {}}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Menu">
          <div
            className="absolute inset-0 bg-primary-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-card-hover flex flex-col animate-slide-in-left">
            <Sidebar
              collapsed={false}
              isMobile
              onClose={() => setMobileOpen(false)}
              onToggleCollapse={onToggleCollapse}
            />
          </aside>
        </div>
      )}
    </>
  );
}
