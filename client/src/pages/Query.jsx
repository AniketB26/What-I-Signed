import { useState } from 'react';
import { FileSearch } from 'lucide-react';
import { useSendQuery } from '../hooks/useQuery';
import { useDocuments } from '../hooks/useDocuments';
import DeskHeader from '../components/layout/DeskHeader';
import QueryInput from '../components/query/QueryInput';
import StreamingAnswer from '../components/query/StreamingAnswer';
import SourceCitation from '../components/query/SourceCitation';
import EmptyState from '../components/ui/EmptyState';

export default function Query() {
  const { answer, sources, isStreaming, sendQuery, error } = useSendQuery();
  const { data } = useDocuments({ status: 'ready', limit: 50 });
  const [filters, setFilters] = useState({});

  const docList = data?.data?.documents || data?.documents || (Array.isArray(data) ? data : []);
  const documents = docList.filter((d) => d.status === 'ready');

  return (
    <div className="space-y-6">
      <DeskHeader edition="Section III / AI Legal Desk" title="Legal Inquiry Desk" description="Ask a question and follow the answer back to your agreements." />
      <section aria-label="File an inquiry" className="broadsheet-card border-t-4 border-t-cobalt-600 p-4 sm:p-5">
        <QueryInput onSubmit={sendQuery} isStreaming={isStreaming} filters={filters} onFiltersChange={setFilters} documents={documents} large />
      </section>
      {error && <p role="alert" className="border border-press-700 bg-press-50 p-3 text-sm text-press-700">{error}</p>}
      <StreamingAnswer answer={answer} isStreaming={isStreaming} />
      {sources.length > 0 && (
        <section aria-labelledby="query-footnotes" className="rule-heavy-top space-y-3 pt-4">
          <h2 id="query-footnotes" className="editorial-kicker text-cobalt-700">Source Footnotes</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {sources.map((source, i) => <SourceCitation key={i} source={source} number={i + 1} />)}
          </div>
        </section>
      )}
      {!answer && !isStreaming && !error && (
        <EmptyState icon={FileSearch} title="What does the fine print say?" description="Ask about a clause, date, or obligation. The answer includes links back to the passages it draws on." />
      )}
    </div>
  );
}
