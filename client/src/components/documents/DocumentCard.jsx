import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Trash2 } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import ProcessingStatus from './ProcessingStatus';
import { useDeleteDocument } from '../../hooks/useDocuments';
import { formatShortDate, formatFileSize } from '../../utils/formatDate';

export default function DocumentCard({ document }) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const deleteMutation = useDeleteDocument();
  const processing = document.status !== 'ready' && document.status !== 'failed';
  const name = document.originalName || document.name;
  const summary = document.summary || document.analysis?.summary;
  const redFlags = document.analysis?.redFlags?.length || 0;

  return (
    <>
      <article className="broadsheet-card broadsheet-card-hover relative flex min-w-0 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3 border-b border-paper-400 pb-2">
          <p className="editorial-kicker flex items-center gap-2 text-cobalt-700"><FileText size={15} aria-hidden="true" /> Filing Record</p>
          <button type="button" className="border border-transparent p-1.5 text-ink-600 hover:border-press-700 hover:text-press-700" aria-label={`Delete ${name}`} onClick={() => setShowDeleteModal(true)}>
            <Trash2 size={15} />
          </button>
        </div>
        <h3 className="break-words font-display text-xl font-bold leading-tight">
          {processing ? name : <Link to={`/documents/${document._id}`} className="hover:text-cobalt-700 hover:underline">{name}</Link>}
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {document.docType && <Badge docType={document.docType} size="xs" />}
          <Badge status={processing ? 'processing' : document.status} size="xs" />
        </div>
        <ul aria-label="Filing metadata" className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-wide text-ink-600">
          <li>{formatShortDate(document.createdAt)}</li>
          {document.fileSize != null && <li>{formatFileSize(document.fileSize)}</li>}
          {!processing && document.status === 'ready' && document.clauseCount != null && (
            <li>{document.clauseCount} {document.clauseCount === 1 ? 'clause' : 'clauses'}</li>
          )}
        </ul>
        {processing ? <ProcessingStatus documentId={document._id} /> : (
          <>
            {summary && <p className="line-clamp-2 font-serif text-base leading-snug text-ink-700">{summary}</p>}
            {redFlags > 0 && (
              <p className="editorial-kicker flex items-center gap-1.5 text-press-700">
                <AlertTriangle size={13} aria-hidden="true" /> {redFlags} red {redFlags === 1 ? 'flag' : 'flags'}
              </p>
            )}
          </>
        )}
      </article>
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Delete Document" size="sm">
        <p className="font-serif text-lg">Delete <strong>{name}</strong>? This cannot be undone.</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" size="sm" loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(document._id, { onSuccess: () => setShowDeleteModal(false) })}
          >
            Delete Document
          </Button>
        </div>
      </Modal>
    </>
  );
}
