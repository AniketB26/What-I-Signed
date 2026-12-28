import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useAlerts } from '../hooks/useAlerts';
import { isUrgentAlert, isUpcomingAlert } from '../utils/alertState';
import DeskHeader from '../components/layout/DeskHeader';
import AlertCard from '../components/alerts/AlertCard';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';

const tabs = [
  { key: 'all', label: 'All', matches: () => true },
  { key: 'upcoming', label: 'Upcoming', matches: (alert) => isUpcomingAlert(alert) },
  { key: 'dismissed', label: 'Dismissed', matches: (alert) => alert.dismissed },
];

export default function Alerts() {
  const [activeTab, setActiveTab] = useState('all');
  const { data, isLoading, error, refetch } = useAlerts();
  const alerts = data?.data?.alerts || data?.alerts || (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
  const filtered = alerts.filter(tabs.find(({ key }) => key === activeTab).matches);
  const urgent = alerts.filter((alert) => isUrgentAlert(alert)).length;

  return (
    <div className="space-y-6">
      <DeskHeader edition="Section V / Dispatches" title="Deadline Wire" description="Track notices, renewals, and deadlines before they pass.">
        {!isLoading && !error && <span className="stamp-badge bg-press-50 text-press-700">{urgent} Urgent</span>}
      </DeskHeader>
      <div role="group" aria-label="Filter deadline alerts" className="flex flex-wrap gap-2">
        {tabs.map(({ key, label, matches }) => (
          <button type="button" key={key} aria-pressed={key === activeTab} onClick={() => setActiveTab(key)} className="editorial-chip">
            {label}{!isLoading && !error ? ` (${alerts.filter(matches).length})` : ''}
          </button>
        ))}
      </div>
      {error ? <EmptyState icon={Bell} title="Could not load alerts" description="Try loading the Deadline Wire again." actionLabel="Try again" onAction={refetch} />
        : isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="card" />)}</div>
        ) : filtered.length ? (
          <div className="grid gap-4 xl:grid-cols-2">{filtered.map((alert) => <AlertCard key={alert._id} alert={alert} />)}</div>
        ) : (
          <EmptyState icon={Bell}
            title={activeTab === 'dismissed' ? 'No dismissed alerts' : activeTab === 'upcoming' ? 'No upcoming alerts' : 'No alerts yet'}
            description={activeTab === 'all' ? 'File agreements with expiry dates or renewal clauses to start receiving alerts.' : 'There are no dispatches in this section.'}
          />
        )}
    </div>
  );
}
