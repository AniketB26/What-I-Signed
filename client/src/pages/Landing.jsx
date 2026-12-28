import { ArrowRight, BellRing, FileSearch, Files, GitCompare, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import VaultMark from '../components/layout/VaultMark';
import useAuthStore from '../store/authStore';
import { formatDate } from '../utils/formatDate';

const dispatches = [
  { label: 'Risk Extraction', color: 'bg-press-50 text-press-700', title: 'Catch the costly clauses.', text: 'Spot auto-renewals, steep penalties, and one-sided terms without hunting through every page.' },
  { label: 'Cited AI Q&A', color: 'bg-cobalt-50 text-cobalt-700', title: 'Go straight to the source.', text: 'Ask a question in your own words and see which passages support the answer.' },
  { label: 'Side-by-Side Diff & Alerts', color: 'bg-forest-50 text-forest-700', title: 'Stay ahead of changes.', text: 'Compare drafts side by side and keep notice periods and renewal dates on your radar.' },
];

const steps = [
  { title: 'File the deed', text: 'Upload a contract, lease, or policy. The archive extracts its text so you can find the details again.' },
  { title: 'Interrogate the fine print', text: 'Review flagged terms or ask a specific question. Check the answer against the cited passages.' },
  { title: 'Track every deadline', text: 'Keep notice periods, renewals, and expiration dates in view long after the ink has dried.' },
];

const sections = [
  { title: 'Vault Archive', icon: Files, accent: 'bg-press-600', color: 'text-press-700', text: 'Keep your agreements together and see what each one says at a glance.' },
  { title: 'AI Legal Desk', icon: FileSearch, accent: 'bg-cobalt-600', color: 'text-cobalt-700', text: 'Ask about a document and follow the citations back to the exact language.' },
  { title: 'Clause Comparator', icon: GitCompare, accent: 'bg-ochre-500', color: 'text-ochre-700', text: 'Set two agreements side by side and see what was added, removed, or rewritten.' },
  { title: 'Deadline Wire', icon: BellRing, accent: 'bg-forest-600', color: 'text-forest-700', text: 'See upcoming obligations and notice windows before the due date slips by.' },
];

const action = 'inline-flex items-center justify-center gap-2 border border-ink-900 font-mono text-xs font-semibold uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-600';
const pressAction = `${action} bg-press-600 text-paper-50 hover:bg-press-700`;
const outlineAction = `${action} bg-paper-50 text-ink-900 hover:bg-paper-200`;

function ClauseExhibit() {
  return (
    <figure className="broadsheet-card mt-8 shadow-ink">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-900 bg-paper-200 px-4 py-2.5 sm:px-5">
        <span className="editorial-kicker">Exhibit A <span className="text-press-700">/</span> Clause Analysis</span>
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-600">Illustrative case</span>
      </figcaption>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold sm:text-2xl">§14.2 — Auto-Renewal Trap</h3>
          <span className="stamp-badge gap-1.5 bg-press-50 text-press-700">
            <TriangleAlert size={13} aria-hidden="true" /> High risk
          </span>
        </div>
        <blockquote className="my-4 border-l-2 border-ochre-500 pl-3 font-serif text-lg italic leading-snug text-ink-700">
          “This Agreement will renew for successive twelve-month terms unless written notice is received
          {' '}<mark className="diff-mark">at least 60 days before the end of the current term.</mark>”
        </blockquote>
        <dl className="grid gap-3 border-t border-paper-400 pt-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <dt className="editorial-kicker text-cobalt-700">AI summary</dt>
            <dd className="mt-1 text-sm leading-relaxed">Miss the notice window and you’re committed to another year.</dd>
          </div>
          <div className="border-t border-paper-400 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <dt className="editorial-kicker text-press-700">Notice due</dt>
            <dd className="mt-1 font-mono text-sm font-semibold">1 NOV · 11:59 PM</dd>
          </div>
        </dl>
      </div>
    </figure>
  );
}

export default function Landing() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const archivePath = isAuthenticated ? '/dashboard' : '/register';
  const today = new Date();

  return (
    <div className="mx-auto max-w-[86rem] px-4 pb-6 sm:px-8 lg:px-12">
      <header>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-ink-900 py-3 font-mono text-[10px] uppercase tracking-wider sm:text-xs">
          <p className="font-semibold">Edition Vol. IV · No. 12</p>
          <time dateTime={formatDate(today, 'yyyy-MM-dd')} className="text-ink-600">{formatDate(today, 'EEEE, MMMM d, yyyy')}</time>
          <p className="hidden text-ink-600 lg:block">Personal Agreement Archive</p>
          <nav aria-label="Account" className="flex items-center gap-4 sm:ml-auto">
            {!isAuthenticated && (
              <Link to="/login" className="font-semibold underline-offset-4 hover:underline">Sign In</Link>
            )}
            <Link to={archivePath} className={`${pressAction} px-3 py-1.5`}>
              {isAuthenticated ? 'Open Vault' : 'Start Free'}
            </Link>
          </nav>
        </div>

        <div className="double-rule-top double-rule-bottom mt-2 grid items-center py-4 sm:py-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-5">
          <p className="hidden border border-ink-900 px-2 py-4 text-center font-mono text-[10px] font-semibold uppercase leading-relaxed tracking-wider lg:block">
            All the Clauses<br />Fit to Know
          </p>
          <h1 className="whitespace-nowrap text-center font-display text-[clamp(1.75rem,10vw,7.5rem)] font-black leading-[1.05] tracking-[-0.065em] lg:text-[clamp(4.5rem,7.7vw,7.5rem)]">
            WHAT I SIGNED
          </h1>
          <p className="hidden border border-ink-900 px-2 py-4 text-center font-mono text-[10px] font-semibold uppercase leading-relaxed tracking-wider lg:block">
            AI-Powered<br />Legal Vault
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-x-3 text-center font-mono text-[9px] font-semibold uppercase tracking-wider sm:text-[10px] lg:hidden">
            <span>All the Clauses Fit to Know</span>
            <span aria-hidden="true" className="text-press-700">◆</span>
            <span>AI-Powered Legal Vault</span>
          </div>
        </div>
      </header>

      <main>
        <section aria-labelledby="front-page-headline" className="grid gap-y-8 py-7 sm:py-9 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8 lg:pr-8">
            <p className="editorial-kicker text-press-700">Special Edition · Contract Intelligence</p>
            <h2 id="front-page-headline" className="mt-4 max-w-[16ch] font-display text-[clamp(2.25rem,5.2vw,5rem)] font-black leading-[1.04] tracking-[-0.045em]">
              Never Sign Blind Again: Read Every Clause Before It Costs You.
            </h2>
            <p className="drop-cap mt-5 max-w-2xl font-serif text-xl leading-snug text-ink-700 sm:text-2xl">
              The details that cost you most rarely make the first page. What I Signed helps you find risky clauses, ask questions grounded in the original document, and remember the dates that matter.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to={archivePath} className={`${pressAction} px-4 py-3 shadow-ink-sm`}>
                Start Your Archive <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {!isAuthenticated && <Link to="/login" className={`${outlineAction} px-4 py-3`}>Sign In</Link>}
            </div>
            <ClauseExhibit />
          </div>

          <aside aria-labelledby="briefing-heading" className="border-t border-ink-900 pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="double-rule-bottom flex items-end justify-between gap-2 pb-3">
              <h2 id="briefing-heading" className="font-display text-2xl font-black uppercase tracking-tight xl:text-3xl">The Briefing</h2>
              <p className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-600">3 Dispatches</p>
            </div>
            <ol className="divide-y divide-paper-400">
              {dispatches.map(({ label, color, title, text }, index) => (
                <li key={label} className="py-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span aria-hidden="true" className="font-mono text-xs text-ink-600">0{index + 1}.</span>
                    <span className={`stamp-badge ${color}`}>{label}</span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold leading-tight">{title}</h3>
                  <p className="mt-2 font-serif text-lg leading-snug text-ink-700">{text}</p>
                </li>
              ))}
            </ol>
          </aside>
        </section>

        <section aria-labelledby="press-heading" className="rule-heavy-top py-7 sm:py-9">
          <p className="editorial-kicker text-press-700">Section II / The Process</p>
          <h2 id="press-heading" className="mt-2 font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">How the Press Works</h2>
          <ol className="mt-5 grid divide-y divide-ink-400 border-y border-ink-900 md:grid-cols-3 md:divide-x md:divide-y-0">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="py-5 md:px-5 md:first:pl-0 md:last:pr-0">
                <h3 className="editorial-kicker leading-relaxed">
                  <span className="mr-2 text-press-700">0{index + 1}.</span>{title}
                </h3>
                <p className="mt-2 font-serif text-lg leading-snug text-ink-700">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="sections-heading" className="double-rule-top py-7 sm:py-9">
          <p className="editorial-kicker text-press-700">Section III / The Index</p>
          <h2 id="sections-heading" className="mt-2 font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">Featured Sections</h2>
          <div className="mt-5 grid grid-cols-1 gap-px border border-ink-900 bg-ink-900 sm:grid-cols-2">
            {sections.map(({ title, icon: Icon, accent, color, text }, index) => (
              <article key={title} className="relative bg-paper-50 p-5 pl-7 sm:p-6 sm:pl-8">
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${accent}`} />
                <div className={`flex items-center justify-between gap-3 ${color}`}>
                  <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
                  <span className="editorial-kicker">Desk 0{index + 1}</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{title}</h3>
                <p className="mt-2 font-serif text-lg leading-snug text-ink-700">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="archive-heading" className="grain flex flex-col items-start justify-between gap-5 border border-ink-900 bg-ink-900 px-5 py-6 text-paper-50 sm:flex-row sm:items-center sm:px-7 sm:py-8">
          <div>
            <p className="editorial-kicker text-ochre-100">Section IV / Your Edition</p>
            <h2 id="archive-heading" className="mt-2 font-display text-3xl font-black leading-tight">Give your agreements a home.</h2>
          </div>
          <Link to={archivePath} className={`${pressAction} shrink-0 px-4 py-3`}>
            {isAuthenticated ? 'Open Vault' : 'Start Your Archive'} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </main>

      <footer className="double-rule-top mt-7 flex flex-wrap items-center justify-between gap-4 pt-4">
        <div className="flex items-center gap-2.5">
          <VaultMark size={34} />
          <p className="font-display text-lg font-black">What I Signed</p>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-600">© {today.getFullYear()} What I Signed · Personal Agreement Archive</p>
      </footer>
    </div>
  );
}
