import { useDocumentStatus } from '../../hooks/useDocumentStatus';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

const stages = {
  // The upload endpoint creates the document as 'queued'; without an entry
  // here it fell through to 'uploaded' and read as a stalled 10%.
  queued: { label: 'Queued', progress: 10 },
  uploaded: { label: 'Uploaded', progress: 10 },
  extracting: { label: 'Extracting text', progress: 30 },
  chunking: { label: 'Chunking content', progress: 50 },
  embedding: { label: 'Creating embeddings', progress: 70 },
  analyzing: { label: 'AI analysis', progress: 85 },
  ready: { label: 'Complete', progress: 100 },
  failed: { label: 'Failed', progress: 0 },
};

export default function ProcessingStatus({ documentId }) {
  const queryClient = useQueryClient();

  const { status, progress } = useDocumentStatus(documentId, () => {
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    queryClient.invalidateQueries({ queryKey: ['document', documentId] });
  });

  const stage = stages[status] || stages.uploaded;
  const displayProgress = progress || stage.progress;

  if (status === 'failed') {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div aria-hidden="true" className="h-2 w-2 bg-press-600" />
          <span className="editorial-kicker text-press-700">Processing failed</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {status !== 'ready' && <Loader2 size={12} aria-hidden="true" className="animate-spin text-ochre-700" />}
          <span className="editorial-kicker">{stage.label}</span>
        </div>
        <span className="font-mono text-xs text-ink-600">{displayProgress}%</span>
      </div>
      <div role="progressbar" aria-label={stage.label} aria-valuenow={displayProgress} className="h-2 overflow-hidden border border-ink-900 bg-paper-200">
        <div
          className={`h-full transition-[width] duration-500 ease-out ${status === 'ready' ? 'bg-forest-600' : 'bg-ochre-500'}`}
          style={{ width: `${displayProgress}%` }}
        />
      </div>
    </div>
  );
}
