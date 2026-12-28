export default function DeskHeader({ edition, title, description, children }) {
  return (
    <header className="double-rule-top double-rule-bottom flex flex-wrap items-end justify-between gap-4 py-5 sm:py-6">
      <div className="min-w-0">
        <p className="editorial-kicker text-press-700">{edition}</p>
        <h1 className="mt-1 break-words font-display text-3xl font-black leading-tight tracking-tight sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 font-serif text-lg leading-snug text-ink-700">{description}</p>}
      </div>
      {children}
    </header>
  );
}
