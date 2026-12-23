import { forwardRef, useId } from 'react';

const control =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:ring-offset-0 aria-[invalid=true]:border-danger disabled:opacity-60';

function Wrapper({ label, error, hint, id, children }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={id} className="block text-sm font-medium">{label}</label>}
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, className = '', ...rest }, ref) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <input ref={ref} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className={`${control} h-10 ${className}`} {...rest} />
    </Wrapper>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, children, className = '', ...rest }, ref) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <select ref={ref} id={id} aria-invalid={Boolean(error)} className={`${control} h-10 ${className}`} {...rest}>
        {children}
      </select>
    </Wrapper>
  );
});

export const Checkbox = forwardRef(function Checkbox({ label, className = '', ...rest }, ref) {
  const id = useId();
  return (
    <label htmlFor={id} className={`flex cursor-pointer items-center gap-2 text-sm ${className}`}>
      <input ref={ref} id={id} type="checkbox" className="h-4 w-4 rounded border-line accent-[rgb(var(--brand))]" {...rest} />
      {label}
    </label>
  );
});

export default function Field({ label, children }) {
  return <label className="block space-y-1.5"><span className="block text-sm font-medium">{label}</span>{children}</label>;
}
