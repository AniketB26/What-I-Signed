import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Eye, FileText } from 'lucide-react';
import { useDocument, useDocuments } from '../hooks/useDocuments';
import { useCompareDocuments } from '../hooks/useQuery';
import DeskHeader from '../components/layout/DeskHeader';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Input from '../components/ui/Input';
import StreamingAnswer from '../components/query/StreamingAnswer';

const docId = (doc) => String(doc?._id || doc?.id || '');

export default function Compare() {
  const [params] = useSearchParams();
  const initialId = params.get('document') || '';
  const { data, isLoading } = useDocuments({ status: 'ready', limit: 50 });
  const { data: initialData } = useDocument(initialId);
  const [docIdA, setDocIdA] = useState(initialId);
  const [docIdB, setDocIdB] = useState('');
  const [topic, setTopic] = useState('');
  const [comparedDocs, setComparedDocs] = useState([]);
  const { compare, comparison, isStreaming, error } = useCompareDocuments();

  const readyDocs = (data?.data?.documents || data?.documents || (Array.isArray(data) ? data : [])).filter((doc) => doc.status === 'ready');
  const initialDoc = initialData?.data?.document || initialData?.data;
  if (initialDoc?.status === 'ready' && !readyDocs.some((doc) => docId(doc) === initialId)) readyDocs.push(initialDoc);

  const selectedA = readyDocs.find((doc) => docId(doc) === docIdA);
  const selectedB = readyDocs.find((doc) => docId(doc) === docIdB);
  const canCompare = selectedA && selectedB && docIdA !== docIdB && topic.trim().length >= 3 && !isStreaming && !isLoading;

  const handleCompare = (event) => {
    event.preventDefault();
    if (!canCompare) return;
    setComparedDocs([selectedA, selectedB]);
    compare({ docIdA, docIdB, topic: topic.trim() });
  };

  return (
    <div className="space-y-6">
      <DeskHeader edition="Section IV / Clause Comparator" title="Comparison Desk" description="Put two agreements side by side and investigate a specific term." />

      <form onSubmit={handleCompare} className="broadsheet-card space-y-4 border-t-4 border-t-cobalt-600 p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-2">
          {[
            { label: 'Exhibit A', name: 'docIdA', id: docIdA, other: docIdB, change: setDocIdA },
            { label: 'Exhibit B', name: 'docIdB', id: docIdB, other: docIdA, change: setDocIdB },
          ].map(({ label, name, id, other, change }) => (
            <label key={label} className="min-w-0 space-y-2 border border-paper-400 bg-paper-200 p-3">
              <span className="editorial-kicker block text-cobalt-700">{label}</span>
              <select id={`compare-${name}`} name={name} value={id} onChange={(event) => change(event.target.value)} disabled={isStreaming} className="desk-field w-full">
                <option value="">Select a document</option>
                {readyDocs.map((doc) => <option key={docId(doc)} value={docId(doc)} disabled={docId(doc) === other}>{doc.originalName || doc.name}</option>)}
              </select>
            </label>
          ))}
        </div>
        <Input id="compare-topic" name="topic" autoComplete="off" label="What do you want to compare?" placeholder="e.g. renewal, termination, or payment terms" value={topic} onChange={(event) => setTopic(event.target.value)} disabled={isStreaming} />
        <Button type="submit" variant="cobalt" icon={ArrowLeftRight} loading={isStreaming} disabled={!canCompare}>Compare Documents</Button>
      </form>

      {error && <p role="alert" className="border border-press-700 bg-press-50 p-3 text-sm text-press-700">{error}</p>}
      {(isStreaming || comparison) && (
        <div className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-2">
            {comparedDocs.map((doc, index) => (
              <Link key={docId(doc)} to={`/documents/${docId(doc)}`} className="broadsheet-card broadsheet-card-hover flex min-w-0 items-center gap-3 p-3">
                <span className="stamp-badge bg-cobalt-50 text-cobalt-700">{index === 0 ? 'A' : 'B'}</span>
                <span className="min-w-0 flex-1 break-words text-sm font-semibold">{doc.originalName || doc.name}</span>
                <Eye size={16} className="shrink-0 text-cobalt-700" aria-hidden="true" />
              </Link>
            ))}
          </div>
          <StreamingAnswer answer={comparison} isStreaming={isStreaming} title="Comparison Report" copyLabel="Copy Comparison" showDiff />
        </div>
      )}
      {!isLoading && !isStreaming && !comparison && readyDocs.length < 2 && (
        <EmptyState icon={FileText} title="Two processed filings are needed" description="Upload more agreements to compare them here." />
      )}
    </div>
  );
}
