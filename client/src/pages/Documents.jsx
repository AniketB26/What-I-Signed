import { useState } from 'react';
import { ChevronUp, Search, Upload } from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';
import { docTypeColors } from '../utils/docTypeColors';
import DeskHeader from '../components/layout/DeskHeader';
import UploadZone from '../components/documents/UploadZone';
import DocumentList from '../components/documents/DocumentList';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

const types = Object.entries(docTypeColors).filter(([value]) => value !== 'lease');
const perPage = 12;

export default function Documents() {
  const [showUpload, setShowUpload] = useState(false);
  const [search, setSearch] = useState('');
  const [docType, setDocType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useDocuments({ page, limit: perPage, search: search.trim(), docType, status });

  const documents = data?.data?.documents || data?.documents || (Array.isArray(data) ? data : []);
  const { total = documents.length, pages = 1 } = data?.data?.pagination || {};
  const hasFilters = Boolean(search.trim() || docType || status);

  const clampedPages = Math.max(1, pages);
  if (!isLoading && !error && data && page > clampedPages) {
    setPage(clampedPages);
  }
  const clear = () => {
    setSearch('');
    setDocType('');
    setStatus('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <DeskHeader edition="Section II / Vault Archive" title="The Archive" description="File, find, and review your agreements.">
        <Button type="button" aria-expanded={showUpload} onClick={() => setShowUpload((open) => !open)} icon={showUpload ? ChevronUp : Upload} variant={showUpload ? 'outline' : 'press'}>
          {showUpload ? 'Hide Filing Desk' : 'Upload Document'}
        </Button>
      </DeskHeader>
      {showUpload && <UploadZone />}

      <section aria-label="Filter documents" className="broadsheet-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Input id="documents-search" name="search" autoComplete="off" label="Search by file name" type="search" icon={Search} maxLength={120} value={search} placeholder="Search the archive…" containerClassName="min-w-[12rem] flex-1" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          <label className="block">
            <span className="editorial-kicker mb-1.5 block">Status</span>
            <select id="documents-status" name="status" className="desk-field h-[46px]" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="ready">Ready</option>
              <option value="processing">Processing</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <Button type="button" variant="outline" disabled={!hasFilters && !search} onClick={clear}>Clear Filters</Button>
        </div>
        <div className="space-y-2 border-t border-paper-400 pt-3">
          <p className="editorial-kicker text-cobalt-700">Document Type</p>
          <div role="group" aria-label="Document type filters" className="flex flex-wrap gap-2">
            <button type="button" className="editorial-chip" aria-pressed={!docType} onClick={() => { setDocType(''); setPage(1); }}>All Types</button>
            {types.map(([value, style]) => (
              <button type="button" key={value} className="editorial-chip" aria-pressed={value === docType} onClick={() => { setDocType(value === docType ? '' : value); setPage(1); }}>
                <span aria-hidden="true" className={`h-2 w-2 border ${style.bg} ${style.border}`} />
                {style.label}
              </button>
            ))}
          </div>
        </div>
      </section>
      <p aria-live="polite" className="editorial-kicker text-ink-700">
        {isLoading ? 'Searching the archive…' : error ? 'Archive temporarily unavailable' : `${total} ${total === 1 ? 'result' : 'results'}`}
      </p>
      <DocumentList documents={documents} isLoading={isLoading} error={error} hasFilters={hasFilters} onUpload={() => setShowUpload(true)} onRetry={refetch} />
      {!isLoading && !error && (pages > 1 || page > 1) && (
        <nav aria-label="Archive pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-900 pt-3">
          <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span className="editorial-kicker">Page {page} / {Math.max(page, pages)}</span>
          <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </nav>
      )}
    </div>
  );
}
