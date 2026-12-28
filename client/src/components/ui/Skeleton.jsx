export default function Skeleton({ className = '', variant = 'text' }) {
  const base =
    'animate-shimmer rounded-none border border-paper-400 bg-gradient-to-r from-paper-300 via-paper-100 to-paper-300 bg-[length:200%_100%]';

  const variants = {
    text: `h-4 w-full ${base}`,
    title: `h-6 w-3/4 ${base}`,
    card: `h-48 w-full ${base}`,
    avatar: `h-10 w-10 ${base}`,
    badge: `h-6 w-20 ${base}`,
    button: `h-10 w-24 ${base}`,
  };

  return <div aria-hidden="true" className={`${variants[variant] || variants.text} ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div className="broadsheet-card space-y-4 p-5">
      <div className="flex items-center justify-between">
        <Skeleton variant="title" className="w-2/3" />
        <Skeleton variant="badge" />
      </div>
      <div className="space-y-2">
        <Skeleton variant="text" />
        <Skeleton variant="text" className="w-5/6" />
      </div>
      <div className="flex gap-2">
        <Skeleton variant="badge" />
        <Skeleton variant="badge" className="w-16" />
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="broadsheet-card flex items-center gap-4 p-5">
          <Skeleton variant="avatar" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" className="w-1/3" />
            <Skeleton variant="text" className="w-2/3" />
          </div>
          <Skeleton variant="badge" />
        </div>
      ))}
    </div>
  );
}
