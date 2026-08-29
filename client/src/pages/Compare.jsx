import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocuments } from '../hooks/useDocuments';
import { useCompareDocuments } from '../hooks/useQuery';
import { FileText, ArrowLeftRight, Eye } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import StreamingAnswer from '../components/query/StreamingAnswer';

const docId = (doc) => String(doc?._id || doc?.id || '');

export default function Compare() {
  const navigate = useNavigate();
  const { data: documents, isLoading } = useDocuments({ limit: 50 });
  const [docIdA, setDocIdA] = useState('');
  const [docIdB, setDocIdB] = useState('');
  const [topic, setTopic] = useState('');
  const { compare, comparison, isStreaming, reset } = useCompareDocuments();

  const docList = documents?.data?.documents || documents?.documents || (Array.isArray(documents) ? documents : []);
  const readyDocs = docList.filter((d) => d.status === 'ready');

  const selectedDocA = readyDocs.find((d) => docId(d) === docIdA);
  const selectedDocB = readyDocs.find((d) => docId(d) === docIdB);

  const handleCompare = (e) => {
    e.preventDefault();
    if (!docIdA || !docIdB || !topic.trim() || isStreaming) return;
    reset();
    compare({ docIdA, docIdB, topic: topic.trim() });
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="heading-display text-3xl md:text-[2.5rem] leading-tight">
          Document Comparison
        </h1>
        <p className="text-sm text-mocha-700 mt-2">
          See how two agreements differ on a specific topic
        </p>
      </div>

      <Card hover={false} padding={false}>
        <form onSubmit={handleCompare} className="space-y-6 p-6 md:p-7">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-warm-800">
                Document A
              </label>
              <select
                value={docIdA}
                onChange={(e) => setDocIdA(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-3 text-sm text-warm-900 focus:outline-none cursor-pointer"
              >
                <option value="">Select a document...</option>
                {readyDocs.map((doc) => (
                  <option key={docId(doc)} value={docId(doc)} disabled={docId(doc) === docIdB}>
                    {doc.originalName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-warm-800">
                Document B
              </label>
              <select
                value={docIdB}
                onChange={(e) => setDocIdB(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-3 text-sm text-warm-900 focus:outline-none cursor-pointer"
              >
                <option value="">Select a document...</option>
                {readyDocs.map((doc) => (
                  <option key={docId(doc)} value={docId(doc)} disabled={docId(doc) === docIdA}>
                    {doc.originalName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-warm-800">
              What do you want to compare?
            </label>
            <div className="glass-input rounded-xl">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., maintenance responsibilities, termination clauses, payment terms..."
                className="w-full bg-transparent px-4 py-3 text-sm text-warm-900 placeholder:text-mocha-500/85 focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isStreaming}
            disabled={!docIdA || !docIdB || topic.trim().length < 3 || isStreaming || isLoading}
            icon={isStreaming ? undefined : ArrowLeftRight}
            className="w-full"
          >
            Compare Documents
          </Button>
        </form>
      </Card>

      {(isStreaming || comparison) && (
        <div className="space-y-5 animate-slideUp">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[selectedDocA, selectedDocB].filter(Boolean).map((doc, i) => (
              <div
                key={docId(doc)}
                className="glass-tile flex items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-gold-600 flex-shrink-0">
                    {i === 0 ? 'A' : 'B'}
                  </span>
                  <div className="glass-soft !rounded-lg p-2 flex-shrink-0">
                    <FileText size={16} strokeWidth={1.7} className="text-mocha-600" />
                  </div>
                  <span className="text-sm font-medium text-warm-900 truncate">
                    {doc.originalName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/documents/${docId(doc)}`)}
                  className="glass-chip flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-mocha-700 hover:text-warm-900"
                >
                  <Eye size={12} /> View
                </button>
              </div>
            ))}
          </div>

          <StreamingAnswer answer={comparison} isStreaming={isStreaming} title="Key Differences & Analysis" />
        </div>
      )}

      {!isStreaming && !comparison && readyDocs.length < 2 && (
        <EmptyState
          icon={FileText}
          title="Not enough documents"
          description="You need at least 2 processed documents to use the comparison feature. Upload more agreements to get started."
        />
      )}
    </div>
  );
}
