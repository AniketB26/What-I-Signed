import { Inbox } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No data found',
  description = "There's nothing here yet.",
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`broadsheet-card flex flex-col items-center justify-center px-6 py-16 ${className}`}
    >
      <div className="mb-6 border border-press-700 bg-press-50 p-4 text-press-700 shadow-ink-sm">
        <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
      </div>

      <h3 className="mb-2.5 text-center font-display text-2xl font-bold text-ink-900">
        {title}
      </h3>
      <p className="mb-6 max-w-md text-center font-serif text-lg leading-relaxed text-ink-700">
        {description}
      </p>

      {actionLabel && onAction && (
        <Button onClick={onAction} size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
