export default function Card({
  children,
  header,
  footer,
  className = '',
  hover = true,
  padding = true,
  variant = 'paper',
  onClick,
  ...props
}) {
  const surface = variant === 'well' ? 'bg-paper-200' : variant === 'soft' ? 'bg-paper-100' : '';

  return (
    <div
      onClick={onClick}
      className={`
        broadsheet-card ${surface} overflow-hidden
        ${hover ? 'broadsheet-card-hover' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      {...props}
    >
      {header && (
        <div className="px-6 py-4 border-b border-ink-900">{header}</div>
      )}
      {padding ? <div className="p-6">{children}</div> : children}
      {footer && (
        <div className="px-6 py-3.5 border-t border-ink-900 bg-paper-200">
          {footer}
        </div>
      )}
    </div>
  );
}
