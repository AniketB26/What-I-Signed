import { Link } from 'react-router-dom';
import { FileText, Bell, BellRing, CheckCircle2, ArrowRight } from 'lucide-react';
import useAuthStore from '../store/authStore';
import { useDocuments } from '../hooks/useDocuments';
import { useAlerts } from '../hooks/useAlerts';
import { useSendQuery } from '../hooks/useQuery';
import { isUpcomingAlert, isUrgentAlert } from '../utils/alertState';
import DeskHeader from '../components/layout/DeskHeader';
import Skeleton, { SkeletonCard } from '../components/ui/Skeleton';
import DocumentCard from '../components/documents/DocumentCard';
import AlertCard from '../components/alerts/AlertCard';
import QueryInput from '../components/query/QueryInput';
import StreamingAnswer from '../components/query/StreamingAnswer';
import SourceCitation from '../components/query/SourceCitation';
import EmptyState from '../components/ui/EmptyState';

function ColumnHeader({ title, to }) {
  return (
    <div className="double-rule-bottom flex flex-wrap items-center justify-between gap-2 pb-2">
      <h2 className="font-display text-2xl font-black">{title}</h2>
      <Link to={to} className="editorial-kicker inline-flex items-center gap-1 text-cobalt-700 underline-offset-2 hover:underline">View all <ArrowRight size={14} aria-hidden="true" /></Link>
    </div>
  );
}

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const { data: docData, isLoading: docsLoading, isError: docsError } = useDocuments({ limit: 4 });
  const ready = useDocuments({ status: 'ready', limit: 1 });
  const { data: alertData, isLoading: alertsLoading, isError: alertsError } = useAlerts();
  const { answer, sources, isStreaming, sendQuery } = useSendQuery();

  const recent = docData?.data?.documents || docData?.documents || (Array.isArray(docData) ? docData : []);
  const alerts = alertData?.data?.alerts || alertData?.alerts || (Array.isArray(alertData) ? alertData : []);
  const upcoming = alerts.filter((alert) => isUpcomingAlert(alert)).slice(0, 3);
  const urgent = alerts.filter((alert) => isUrgentAlert(alert)).length;
  const stats = [
    { label: 'Total Filings', value: docData?.data?.pagination?.total ?? recent.length, loading: docsLoading, error: docsError, icon: FileText, accent: 'border-t-cobalt-600 text-cobalt-700' },
    { label: 'Ready to Read', value: ready.data?.data?.pagination?.total ?? 0, loading: ready.isLoading, error: ready.isError, icon: CheckCircle2, accent: 'border-t-forest-600 text-forest-700' },
    { label: 'Upcoming Deadlines', value: alerts.filter((alert) => isUpcomingAlert(alert)).length, loading: alertsLoading, error: alertsError, icon: Bell, accent: 'border-t-ochre-500 text-ochre-700' },
    { label: 'Urgent Dispatches', value: urgent, loading: alertsLoading, error: alertsError, icon: BellRing, accent: 'border-t-press-600 text-press-700' },
  ];

  return (
    <div className="space-y-7">
      <DeskHeader edition="Section I / Subscriber Edition" title="The Front Desk" description={`Welcome back, ${user?.name || 'reader'}. Here’s what’s happening with your agreements.`} />
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, value, loading, error, icon: Icon, accent }) => (
          <div key={label} className={`broadsheet-card border-t-4 p-3 sm:p-4 ${accent}`}>
            <dt className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"><Icon size={17} aria-hidden="true" />{label}</dt>
            <dd className="mt-2 font-display text-3xl font-black text-ink-900">{loading ? <Skeleton className="max-w-10" /> : error ? '—' : value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="quick-inquiry" className="broadsheet-card space-y-3 border-l-4 border-l-press-600 p-4 sm:p-5">
        <h2 id="quick-inquiry" className="font-display text-2xl font-black">Quick Inquiry</h2>
        <QueryInput onSubmit={sendQuery} isStreaming={isStreaming} placeholder="Ask a quick question about your documents…" showFilters={false} />
        <StreamingAnswer answer={answer} isStreaming={isStreaming} />
        {sources.length > 0 && (
          <div className="grid gap-2 lg:grid-cols-2">{sources.map((source, i) => <SourceCitation key={i} source={source} number={i + 1} />)}</div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="space-y-3">
          <ColumnHeader title="Recent Filings" to="/documents" />
          {docsLoading ? <SkeletonCard /> : docsError ? (
            <EmptyState icon={FileText} title="Could not load filings" description="Try again from the archive." />
          ) : recent.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{recent.map((doc) => <DocumentCard key={doc._id} document={doc} />)}</div>
          ) : <EmptyState icon={FileText} title="No filings yet" description="Upload your first agreement from the archive." />}
        </section>
        <section className="space-y-3 xl:border-l xl:border-ink-900 xl:pl-6">
          <ColumnHeader title="Upcoming Deadline Wire" to="/alerts" />
          {alertsLoading ? <SkeletonCard /> : alertsError ? (
            <EmptyState icon={Bell} title="Could not load deadlines" description="Try again from the Deadline Wire." />
          ) : upcoming.length ? (
            <div className="grid gap-3">{upcoming.map((alert) => <AlertCard key={alert._id} alert={alert} />)}</div>
          ) : <EmptyState icon={Bell} title="No upcoming deadlines" description="New notice and renewal dates will appear here." />}
        </section>
      </div>
    </div>
  );
}
