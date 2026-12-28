import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import VaultBackdrop from './VaultBackdrop';
import { formatDate } from '../../utils/formatDate';

export default function PageWrapper() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMobileMenu = () => setMobileMenuOpen(false);
  const today = new Date();

  return (
    <div className="min-h-screen">
      <VaultBackdrop />

      <div className="hidden md:block">
        <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)} />
      </div>

      <Navbar onMenuToggle={() => setMobileMenuOpen((open) => !open)} isMenuOpen={mobileMenuOpen} />

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Dismiss menu"
            className="absolute inset-0 bg-ink-900/40"
            onClick={closeMobileMenu}
          />
          <Sidebar collapsed={false} onToggle={closeMobileMenu} onNavigate={closeMobileMenu} />
        </div>
      )}

      <main
        className={`min-h-screen pt-16 transition-[margin] duration-300 ease-out md:pt-0 ${sidebarCollapsed ? 'md:ml-[72px]' : 'md:ml-64'}`}
      >
        <header className="double-rule-bottom bg-paper-50 px-4 py-3 md:px-8 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-700 sm:text-xs">
            <span className="text-press-700">Vault Edition <span aria-hidden="true">/</span> Private Archive</span>
            <time dateTime={formatDate(today, 'yyyy-MM-dd')}>{formatDate(today, 'EEEE, MMMM d, yyyy')}</time>
          </div>
        </header>
        <div className="mx-auto max-w-7xl p-4 md:p-8 lg:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
