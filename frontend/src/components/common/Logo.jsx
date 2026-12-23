// A generic bracket mark in four accent colors. Not an official Google or GDG logo.
export function LogoMark({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M12 9 5.5 16 12 23" fill="none" stroke="#4285f4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9l6.5 7L20 23" fill="none" stroke="#34a853" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="13" r="1.8" fill="#ea4335" />
      <circle cx="16" cy="19" r="1.8" fill="#fbbc04" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-sm font-semibold">Web Development Hub</span>
        <span className="block text-xs text-muted">GDG department</span>
      </span>
    </span>
  );
}
