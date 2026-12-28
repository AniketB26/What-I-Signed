import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, BookOpen, Calendar, FileText, GitCompare, MessageSquare, Shield, Trash2, Users } from 'lucide-react';
import { useDeleteDocument, useDocument } from '../hooks/useDocuments';
import { useSendQuery } from '../hooks/useQuery';
import { formatDate, formatFileSize } from '../utils/formatDate';
import { getSeverityColor } from '../utils/docTypeColors';
import DeskHeader from '../components/layout/DeskHeader';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import QueryInput from '../components/query/QueryInput';
import StreamingAnswer from '../components/query/StreamingAnswer';
import SourceCitation from '../components/query/SourceCitation';
import ProcessingStatus from '../components/documents/ProcessingStatus';

const tabs = [
  { id: 'summary', label: 'Summary', icon: BookOpen },
  { id: 'clauses', label: 'Clauses', icon: Shield },
  { id: 'redflags', label: 'Red Flags', icon: AlertTriangle },
  { id: 'ask', label: 'Ask', icon: MessageSquare },
];


function SummaryTab({ document }) {
  const clauses = document.extractedClauses || {};
  const parties = clauses.parties || [];
  const keyDates = clauses.keyDates || [];

  return (
    <div className="space-y-4">
      <section className="broadsheet-card border-l-4 border-l-cobalt-600 p-4 sm:p-5">
        <h2 className="editorial-kicker text-cobalt-700">AI Summary / Editorial Note</h2>
        <p className="mt-3 whitespace-pre-line break-words font-serif text-xl leading-snug text-ink-800">{document.summary || 'No summary is available for this document.'}</p>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {parties.length > 0 && (
          <section className="broadsheet-card p-4">
            <h2 className="editorial-kicker flex items-center gap-2 text-cobalt-700"><Users size={15} aria-hidden="true" /> Parties</h2>
            <ul className="mt-2 divide-y divide-paper-400">
              {parties.map((party, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  {typeof party === 'string' ? party : party.name}
                  {party.role && <Badge color="cobalt" size="xs">{party.role}</Badge>}
                </li>
              ))}
            </ul>
          </section>
        )}
        {keyDates.length > 0 && (
          <section className="broadsheet-card p-4">
            <h2 className="editorial-kicker flex items-center gap-2 text-ochre-700"><Calendar size={15} aria-hidden="true" /> Key Dates</h2>
            <dl className="mt-2 divide-y divide-paper-400">
              {keyDates.map((item, i) => (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <dt>{item.label || item.type}</dt>
                  <dd className="font-mono text-xs font-semibold">{item.date ? formatDate(item.date) : item.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {(clauses.depositAmount || clauses.monthlyAmount) && (
          <section className="broadsheet-card p-4 lg:col-span-2">
            <h2 className="editorial-kicker text-forest-700">Financial Terms</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {clauses.depositAmount && <div className="border border-paper-400 bg-paper-200 p-3"><dt className="font-mono text-xs">Deposit</dt><dd className="mt-1 font-semibold">{clauses.depositAmount}</dd></div>}
              {clauses.monthlyAmount && <div className="border border-paper-400 bg-paper-200 p-3"><dt className="font-mono text-xs">Monthly Amount</dt><dd className="mt-1 font-semibold">{clauses.monthlyAmount}</dd></div>}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}

function ClausesTab({ document }) {
  const clauses = document.extractedClauses || {};
  const entries = [
    ...(clauses.noticePeriod ? [{ title: 'Notice Period', text: clauses.noticePeriod, stamp: 'Review window', color: 'ochre' }] : []),
    ...(typeof clauses.autoRenewal === 'boolean' ? [{ title: 'Auto-Renewal', text: clauses.autoRenewal ? 'Yes' : 'No', stamp: clauses.autoRenewal ? 'Review renewal' : 'No renewal', color: clauses.autoRenewal ? 'ochre' : 'forest' }] : []),
    ...(clauses.penaltyClauses || []).map((text) => ({ title: 'Penalty Clause', text, stamp: 'Review penalty', color: 'press' })),
  ];

  if (!entries.length) {
    return <EmptyState icon={Shield} title="No clauses extracted yet" description="Extracted clauses will appear here when available." />;
  }
  return (
    <ol className="space-y-3" aria-label="Extracted clauses">
      {entries.map(({ title, text, stamp, color }, index) => (
        <li key={index} className="broadsheet-card flex gap-3 p-4">
          <span className="shrink-0 font-mono text-xs text-cobalt-700">§{index + 1}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold">{title}</h2>
              <Badge color={color} size="xs">{stamp}</Badge>
            </div>
            <p className="mt-1 break-words font-serif text-lg leading-snug text-ink-700">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function RedFlagsTab({ redFlags }) {
  if (!redFlags.length) {
    return <EmptyState icon={Shield} title="No red flags detected" description="The analysis didn’t flag any terms. Always review the original agreement." />;
  }
  return (
    <ul className="space-y-3" aria-label="Red flags">
      {redFlags.map((flag, i) => {
        const { text } = getSeverityColor(flag.severity || 'medium');
        const color = flag.severity === 'high' ? 'press' : flag.severity === 'low' ? 'cobalt' : 'ochre';
        return (
          <li key={i} className="broadsheet-card flex items-start gap-3 p-4">
            <AlertTriangle size={18} className={`mt-1 shrink-0 ${text}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words font-display text-lg font-bold">{flag.clause || 'Warning'}</h2>
                {flag.severity && <Badge color={color} size="xs">{flag.severity} risk</Badge>}
              </div>
              <p className="mt-1 break-words font-serif text-lg leading-snug text-ink-700">{flag.explanation}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function AskTab({ documentId }) {
  const { answer, sources, isStreaming, sendQuery } = useSendQuery();

  return (
    <section aria-label="Ask about this document" className="space-y-4">
      <QueryInput onSubmit={(question) => sendQuery(question, { documentId })} isStreaming={isStreaming} placeholder="Ask about this document…" showFilters={false} />
      <StreamingAnswer answer={answer} isStreaming={isStreaming} />
      {sources.length > 0 && (
        <div className="grid gap-2 lg:grid-cols-2">
          {sources.map((source, i) => <SourceCitation key={i} source={source} number={i + 1} />)}
        </div>
      )}
    </section>
  );
}

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, error } = useDocument(id);
  const deleteMutation = useDeleteDocument();
  const [activeTab, setActiveTab] = useState('summary');
  const [showDelete, setShowDelete] = useState(false);

  const document = data?.data?.document || data?.data || data?.document || data;
  if (isLoading) return <Spinner size="lg" className="py-20" />;
  if (error || !document) {
    return <EmptyState icon={FileText} title="Document not found" description="This filing could not be opened." actionLabel="Back to the Archive" onAction={() => navigate('/documents')} />;
  }

  const name = document.originalName || document.name;
  const ready = document.status === 'ready';
  const processing = !ready && document.status !== 'failed';
  const redFlags = document.extractedClauses?.redFlags || [];
  const highRisk = redFlags.some((flag) => flag.severity === 'high');

  return (
    <div className="space-y-5">
      <Link to="/documents" className="editorial-kicker inline-flex items-center gap-2 text-cobalt-700 underline-offset-2 hover:underline"><ArrowLeft size={15} aria-hidden="true" /> Back to the Archive</Link>
      <DeskHeader edition="Case File / Exhibit" title={name}>
        <div className="flex flex-wrap gap-2">
          {document.docType && <Badge docType={document.docType} />}
          <Badge status={processing ? 'processing' : document.status} />
          {redFlags.length > 0 && (
            <Badge color={highRisk ? 'press' : 'ochre'}>{redFlags.length} {redFlags.length === 1 ? 'Risk Flag' : 'Risk Flags'}</Badge>
          )}
        </div>
      </DeskHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="editorial-kicker text-ink-600">Filed {formatDate(document.createdAt)}{document.fileSize != null && ` · ${formatFileSize(document.fileSize)}`}</p>
        <div className="flex flex-wrap gap-2">
          {ready && (
            <>
              <Button type="button" variant="press" size="sm" icon={MessageSquare} onClick={() => setActiveTab('ask')}>Ask about this doc</Button>
              <Link to={`/compare?document=${encodeURIComponent(document._id)}`} className="editorial-chip"><GitCompare size={14} aria-hidden="true" /> Compare</Link>
            </>
          )}
          <Button type="button" variant="danger" size="sm" icon={Trash2} onClick={() => setShowDelete(true)}>Delete</Button>
        </div>
      </div>

      {processing ? <div className="broadsheet-card p-4"><ProcessingStatus documentId={document._id} /></div> : (
        <>
          <div role="group" aria-label="Case file sections" className="flex flex-wrap gap-2 border-b border-ink-900 pb-3">
            {tabs.filter((tab) => ready || tab.id !== 'ask').map(({ id: tabId, label, icon: Icon }) => (
              <button key={tabId} type="button" aria-pressed={activeTab === tabId} onClick={() => setActiveTab(tabId)} className="editorial-chip"><Icon size={15} aria-hidden="true" />{label}</button>
            ))}
          </div>
          {activeTab === 'summary' && <SummaryTab document={document} />}
          {activeTab === 'clauses' && <ClausesTab document={document} />}
          {activeTab === 'redflags' && <RedFlagsTab redFlags={redFlags} />}
          {ready && activeTab === 'ask' && <AskTab documentId={document._id} />}
        </>
      )}
      <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Delete Document" size="sm">
        <p className="font-serif text-lg">Delete <strong>{name}</strong>? This cannot be undone.</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowDelete(false)}>Cancel</Button>
          <Button type="button" variant="danger" size="sm" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(document._id, { onSuccess: () => navigate('/documents') })}>Delete Document</Button>
        </div>
      </Modal>
    </div>
  );
}
