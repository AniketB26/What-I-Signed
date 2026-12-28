import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/formatDate';
import VaultBackdrop from './VaultBackdrop';
import VaultMark from './VaultMark';

export default function SubscriberDesk({ edition, title, description, children, alternate }) {
  const today = new Date();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8 sm:px-8">
      <VaultBackdrop />
      <header className="double-rule-top double-rule-bottom mb-6 py-4 text-center">
        <Link to="/" className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <VaultMark size={36} />
          <span className="font-display text-3xl font-black tracking-tight sm:text-5xl">WHAT I SIGNED</span>
        </Link>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink-700">
          Subscriber Edition · <time dateTime={formatDate(today, 'yyyy-MM-dd')}>{formatDate(today, 'EEEE, MMMM d, yyyy')}</time>
        </p>
      </header>
      <section className="broadsheet-card shadow-ink">
        <div className="border-b border-ink-900 bg-paper-200 px-5 py-2.5 sm:px-8">
          <p className="editorial-kicker text-press-700">{edition}</p>
        </div>
        <div className="p-5 sm:p-8">
          <h1 className="font-display text-3xl font-black tracking-tight">{title}</h1>
          <p className="mb-5 mt-1 font-serif text-lg text-ink-700">{description}</p>
          {children}
          <p className="mt-6 border-t border-paper-400 pt-4 text-center text-sm text-ink-700">{alternate}</p>
        </div>
      </section>
    </main>
  );
}
