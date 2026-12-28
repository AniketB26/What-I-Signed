import { FileText } from 'lucide-react';
import DocumentCard from './DocumentCard';
import EmptyState from '../ui/EmptyState';
import { SkeletonCard } from '../ui/Skeleton';

export default function DocumentList({ documents, isLoading, error, onUpload, onRetry, hasFilters }) {
  if (error) {
    return <EmptyState icon={FileText} title="Could not load the archive" description="Try loading your filings again." actionLabel="Try again" onAction={onRetry} />;
  }
  if (isLoading) {
    return (
      <div aria-label="Loading filings" className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }
  if (!documents.length) {
    return (
      <EmptyState icon={FileText}
        title={hasFilters ? 'No matching documents' : 'No filings on record'}
        description={hasFilters ? 'Try a different file name or clear your filters.' : 'Upload your first agreement to start the archive.'}
        actionLabel={hasFilters ? undefined : 'Upload Your First Document'}
        onAction={hasFilters ? undefined : onUpload}
      />
    );
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {documents.map((doc) => <DocumentCard key={doc._id} document={doc} />)}
    </div>
  );
}
