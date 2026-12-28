import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import VaultMark from './VaultMark';

export default function Navbar({ onMenuToggle, isMenuOpen }) {
  return (
    <header className="double-rule-bottom grain fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between bg-paper-100 px-4 md:hidden">
      <Link to="/" className="flex items-center gap-2.5">
        <VaultMark size={34} />
        <div>
          <p className="font-display text-lg font-black leading-tight">What I Signed</p>
          <p className="font-mono text-[9px] uppercase tracking-widest text-ink-600">Agreement Archive</p>
        </div>
      </Link>
      <button
        type="button"
        onClick={onMenuToggle}
        className="border border-ink-900 bg-paper-50 p-2 transition-colors hover:bg-paper-200"
        aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
    </header>
  );
}
