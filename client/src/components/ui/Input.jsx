import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  {
    label,
    error,
    id,
    icon: Icon,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className="editorial-kicker block text-ink-800">
          {label}
        </label>
      )}
      <div
        className={`group flex items-center rounded-none border bg-paper-50 focus-within:outline focus-within:outline-1 focus-within:outline-offset-1 ${
          error ? 'border-press-700 focus-within:outline-press-700' : 'border-ink-900 focus-within:outline-cobalt-600'
        }`}
      >
        {Icon && (
          <span aria-hidden="true" className="pl-3.5 text-ink-600 transition-colors group-focus-within:text-cobalt-700">
            <Icon size={18} />
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`
            w-full bg-transparent
            text-ink-900 placeholder:text-ink-500
            focus:outline-none
            disabled:opacity-50 disabled:cursor-not-allowed
            ${Icon ? 'pl-2.5 pr-4' : 'px-4'}
            py-3 text-sm
            ${className}
          `}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="text-xs text-press-700">{error}</p>
      )}
    </div>
  );
});

export default Input;
