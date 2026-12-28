import { useState } from 'react';
import { Sparkles, Search, X } from 'lucide-react';
import Button from '../ui/Button';

const suggestions = [
  'What are the termination clauses in my contracts?',
  'Do any of my documents have auto-renewal?',
  'What penalties exist for early termination?',
  'Summarize my financial obligations',
];

export default function QueryInput({
  onSubmit,
  isStreaming = false,
  filters = {},
  onFiltersChange,
  documents = [],
  showFilters = true,
  placeholder = 'Ask a question about your documents...',
  large = false,
}) {
  const [question, setQuestion] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || isStreaming) return;
    onSubmit(question, filters);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuestion(suggestion);
    onSubmit(suggestion, filters);
  };

  return (
    <div className="space-y-4">
      {/* Search pill */}
      <form onSubmit={handleSubmit}>
        <div
          className={`
            group flex items-center gap-2 border border-ink-900 bg-paper-50 focus-within:outline focus-within:outline-1 focus-within:outline-offset-1 focus-within:outline-cobalt-600 sm:gap-3
            ${large ? 'p-2 pl-3 sm:pl-5' : 'p-1.5 pl-3'}
          `}
        >
          <Search
            size={18}
            aria-hidden="true"
            className="shrink-0 text-ink-600 transition-colors group-focus-within:text-press-700"
          />
          <input
            id="query-question"
            name="question"
            autoComplete="off"
            value={question}
            aria-label="Your question"
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={placeholder}
            disabled={isStreaming}
            className={`
              flex-1 min-w-0 bg-transparent text-ink-900 placeholder:text-ink-500
              focus:outline-none disabled:opacity-50
              ${large ? 'py-3 text-base' : 'py-2 text-sm'}
            `}
          />
          {question && !isStreaming && (
            <button
              type="button"
              onClick={() => setQuestion('')}
              className="p-1.5 text-ink-600 transition-colors hover:bg-paper-200 hover:text-ink-900"
              aria-label="Clear question"
            >
              <X size={16} />
            </button>
          )}
          <Button
            type="submit"
            variant="press"
            size={large ? 'md' : 'sm'}
            disabled={!question.trim() || isStreaming}
            loading={isStreaming}
            icon={Sparkles}
            className="shrink-0"
          >
            {large ? 'Ask AI' : 'Ask'}
          </Button>
        </div>
      </form>

      {/* Document scope filter */}
      {showFilters && onFiltersChange && (
        <label className="flex flex-wrap items-center gap-2">
          <span className="editorial-kicker text-cobalt-700">Document Scope</span>
          <select
            id="query-document"
            name="documentId"
            value={filters.documentId || ''}
            onChange={(e) =>
              onFiltersChange({ ...filters, documentId: e.target.value || undefined })
            }
            className="desk-field max-w-full"
            disabled={isStreaming}
          >
            <option value="">All documents</option>
            {documents.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.originalName || doc.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Suggestion chips */}
      {!question && !isStreaming && large && (
        <div className="flex flex-wrap gap-2.5 animate-fadeIn">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => handleSuggestionClick(suggestion)}
              className="editorial-chip"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
