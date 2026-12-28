import { AlertCircle, AlarmClock, Clock, FileText, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeDate } from '../../utils/formatDate';
import { isOverdueAlert, isUrgentAlert, isUpcomingAlert } from '../../utils/alertState';
import Button from '../ui/Button';
import { useDismissAlert, useSnoozeAlert } from '../../hooks/useAlerts';

export default function AlertCard({ alert }) {
  const dismissMutation = useDismissAlert();
  const snoozeMutation = useSnoozeAlert();
  const due = Date.parse(alert.dueDate);
  const overdue = isOverdueAlert(alert);
  const documentId = alert.documentId?._id || alert.documentId;
  const documentName = alert.documentId?.originalName || alert.documentName;
  const resolved = alert.dismissed || alert.acknowledged;
  const urgent = isUrgentAlert(alert);
  const upcoming = isUpcomingAlert(alert);
  const rail = resolved ? 'border-l-forest-600' : urgent ? 'border-l-press-600' : upcoming ? 'border-l-ochre-500' : 'border-l-cobalt-600';
  const stamp = resolved ? 'bg-forest-50 text-forest-700' : urgent ? 'bg-press-50 text-press-700' : upcoming ? 'bg-ochre-50 text-ochre-700' : 'bg-cobalt-50 text-cobalt-700';
  const label = alert.dismissed ? 'Dismissed' : alert.acknowledged ? 'Acknowledged' : overdue ? 'Overdue' : urgent ? 'Urgent' : upcoming ? 'Upcoming' : 'Notice';

  return (
    <article className={`broadsheet-card border-l-4 ${rail} p-4`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-paper-400 pb-2">
        <p className="editorial-kicker flex items-center gap-1.5 text-ink-700"><AlertCircle size={14} aria-hidden="true" /> Deadline Wire</p>
        <span className={`stamp-badge ${stamp}`}>{label}</span>
      </div>
      <p className="break-words font-serif text-lg leading-snug">{alert.message}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink-600">
        {documentName && (documentId ? (
          <Link to={`/documents/${documentId}`} className="inline-flex items-center gap-1 break-words text-cobalt-700 underline-offset-2 hover:underline">
            <FileText size={13} className="shrink-0" aria-hidden="true" /> {documentName}
          </Link>
        ) : <span>{documentName}</span>)}
        {Number.isFinite(due) && (
          <span className={`inline-flex items-center gap-1 ${overdue ? 'text-press-700' : ''}`}>
            <Clock size={13} aria-hidden="true" /> Due {formatRelativeDate(alert.dueDate)}
          </span>
        )}
      </div>
      {!resolved && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" icon={AlarmClock} loading={snoozeMutation.isPending} onClick={() => snoozeMutation.mutate({ id: alert._id, days: 7 })}>Snooze 7 days</Button>
          <Button type="button" variant="ghost" size="sm" icon={X} loading={dismissMutation.isPending} onClick={() => dismissMutation.mutate(alert._id)}>Dismiss</Button>
        </div>
      )}
    </article>
  );
}
