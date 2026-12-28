import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SourceCitation({ source, number = 1 }) {
  const metadata = [
    source.page && `Page ${source.page}`,
    source.section,
    Number.isFinite(source.relevance) && `${Math.round(source.relevance * 100)}% relevant`,
  ].filter(Boolean);

  return (
    <div className="broadsheet-card border-l-4 border-l-cobalt-600 px-3 py-2.5">
      <div className="flex items-start gap-2">
        <span className="font-mono text-xs font-semibold text-cobalt-700">[{number}]</span>
        <details className="min-w-0 flex-1">
          <summary className="cursor-pointer break-words text-sm font-semibold marker:text-cobalt-700">
            {source.documentName || source.name || 'Source document'}
          </summary>
          <blockquote className="mt-2 border-t border-paper-400 pt-2 font-serif text-base leading-snug text-ink-700">
            {source.excerpt || 'No excerpt available.'}
          </blockquote>
        </details>
        {source.documentId && (
          <Link to={`/documents/${source.documentId}`} aria-label="View source document" className="text-cobalt-700 hover:text-ink-900">
            <ExternalLink size={15} />
          </Link>
        )}
      </div>
      {metadata.length > 0 && (
        <p className="mt-1 pl-7 font-mono text-[10px] uppercase tracking-wider text-ink-600">{metadata.join(' · ')}</p>
      )}
    </div>
  );
}
