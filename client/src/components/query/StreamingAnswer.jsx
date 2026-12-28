import { useEffect, useRef } from 'react';
import { Copy, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../ui/Button';

function inlineText(text, showDiff) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return showDiff
        ? <mark key={index} className="diff-mark font-semibold">{part.slice(2, -2)}</mark>
        : <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={index} className="bg-paper-200 px-1 font-mono text-sm">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function answerLines(answer, showDiff) {
  return answer.split('\n').map((line, index) => {
    if (!line.trim()) return <br key={index} />;
    if (/^#{1,6} /.test(line)) {
      return <h3 key={index} className="mt-2 font-display text-xl font-bold">{inlineText(line.replace(/^#+ /, ''), showDiff)}</h3>;
    }
    if (line.startsWith('> ')) {
      return <blockquote key={index} className="my-2 border-l-2 border-ochre-500 pl-3 italic">{inlineText(line.slice(2), showDiff)}</blockquote>;
    }
    if (/^[-•] /.test(line)) {
      return <p key={index} className="pl-4">• {inlineText(line.slice(2), showDiff)}</p>;
    }
    return <p key={index}>{inlineText(line, showDiff)}</p>;
  });
}

export default function StreamingAnswer({ answer, isStreaming, title = 'AI Answer', copyLabel = 'Copy Answer', showDiff = false }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (isStreaming && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [answer, isStreaming]);

  if (!answer && !isStreaming) return null;

  const copyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  return (
    <article className="broadsheet-card overflow-hidden">
      <header className="double-rule-bottom flex flex-wrap items-center justify-between gap-2 bg-paper-200 px-4 py-3 sm:px-5">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {isStreaming ? (
          <p role="status" className="editorial-kicker flex items-center gap-2 text-press-700">
            <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Generating
          </p>
        ) : answer.trim() && (
          <Button type="button" variant="outline" size="sm" icon={Copy} onClick={copyAnswer}>{copyLabel}</Button>
        )}
      </header>
      <div ref={containerRef} className="scrollbar-thin max-h-96 overflow-y-auto break-words px-4 py-4 font-serif text-lg leading-relaxed text-ink-800 sm:px-5">
        {answer ? answerLines(answer, showDiff) : <p>Reviewing the fine print…</p>}
        {isStreaming && (
          <span aria-hidden="true" className="inline-block h-4 w-1 animate-pulse bg-press-600 align-middle" />
        )}
      </div>
    </article>
  );
}
