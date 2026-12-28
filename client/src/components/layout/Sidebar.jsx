import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileText, Search, GitCompare, Bell, LogOut, ChevronLeft, ChevronRight, Newspaper } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import { authService } from '../../services/auth';
import VaultMark from './VaultMark';

const navItems = [
  { to: '/', label: 'Front Page', icon: Newspaper },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/documents', label: 'Vault Archive', icon: FileText },
  { to: '/query', label: 'AI Legal Desk', icon: Search },
  { to: '/compare', label: 'Clause Comparator', icon: GitCompare },
  { to: '/alerts', label: 'Deadline Wire', icon: Bell },
];

export default function Sidebar({ collapsed, onToggle, onNavigate }) {
  const { user, logout: logoutStore } = useAuthStore();
  const navigate = useNavigate();
  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Continue with logout even if API fails
    }
    logoutStore();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <aside
      className={`grain fixed bottom-0 left-0 z-40 flex flex-col border-r border-ink-900 bg-paper-200 transition-[width] duration-300 ease-out ${collapsed ? 'w-[72px]' : 'w-64'} ${onNavigate ? 'top-16' : 'top-0'}`}
    >
      <Link
        to="/"
        onClick={onNavigate}
        aria-label="What I Signed front page"
        className={`double-rule-bottom flex shrink-0 items-center gap-3 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}
      >
        <VaultMark size={collapsed ? 36 : 40} />
        {!collapsed && (
          <div className="min-w-0 whitespace-nowrap">
            <p className="font-display text-xl font-black leading-tight">What I Signed</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink-600">Agreement Archive</p>
          </div>
        )}
      </Link>

      <nav aria-label="Vault sections" className="scrollbar-thin flex-1 overflow-y-auto px-3 py-5">
        {!collapsed && (
          <p className="editorial-kicker mb-2 px-2 text-press-700">Index / Sections</p>
        )}
        {navItems.map(({ to, label, icon: Icon }, index) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            aria-label={collapsed ? label : undefined}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `
              flex items-center gap-2.5 border-b border-paper-400 py-3 text-sm font-semibold transition-colors
              ${collapsed ? 'justify-center px-0' : 'px-2'}
              ${isActive ? 'border-l-2 border-l-press-600 bg-ink-900 text-paper-50' : 'text-ink-800 hover:bg-paper-300'}
            `}
          >
            {!collapsed && <span className="font-mono text-[10px] opacity-75">{String(index + 1).padStart(2, '0')}</span>}
            <Icon size={17} className="shrink-0" aria-hidden="true" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={onToggle}
        className="mx-3 mb-3 hidden justify-center border border-ink-900 py-1.5 text-ink-700 transition-colors hover:bg-paper-300 md:flex"
        title={toggleLabel}
        aria-label={toggleLabel}
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      <div className={`double-rule-top flex items-center gap-2 px-3 py-4 ${collapsed ? 'justify-center' : ''}`}>
        {!collapsed && (
          <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink-900 bg-paper-50 font-display font-black">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-press-700">Subscriber Edition</p>
              <p className="truncate text-xs font-semibold">{user?.name || 'User'}</p>
              {user?.email && <p className="truncate text-xs text-ink-600">{user.email}</p>}
            </div>
          </>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="shrink-0 border border-transparent p-2 text-ink-700 transition-colors hover:border-press-700 hover:bg-press-50 hover:text-press-700"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
