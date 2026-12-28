import { Loader2 } from 'lucide-react';

const outline = 'border-ink-900 bg-paper-50 text-ink-900 enabled:hover:bg-paper-200';
const variants = {
  primary: 'border-ink-900 bg-ink-900 text-paper-50 enabled:hover:bg-ink-700',
  press: 'border-press-700 bg-press-600 text-paper-50 enabled:hover:bg-press-700',
  cobalt: 'border-cobalt-700 bg-cobalt-600 text-paper-50 enabled:hover:bg-cobalt-700',
  gold: 'border-ochre-700 bg-ochre-100 text-ink-900 enabled:hover:bg-ochre-500',
  secondary: outline,
  danger: 'border-press-700 bg-press-50 text-press-700 enabled:hover:bg-press-100',
  ghost: 'border-transparent text-ink-700 enabled:hover:bg-paper-200',
  outline,
};

const sizes = {
  sm: 'px-3.5 py-1.5 text-xs gap-1.5',
  md: 'px-5 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={`
        relative inline-flex items-center justify-center rounded-none border font-semibold
        transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-600
        disabled:opacity-60 disabled:cursor-not-allowed
        ${variants[variant] || variants.primary}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <Loader2 className="animate-spin" size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} />
      ) : Icon ? (
        <Icon size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} />
      ) : null}
      {children}
    </button>
  );
}
