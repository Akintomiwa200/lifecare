export function HospitalMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <rect width="48" height="48" rx="13" fill="var(--theme-accent-soft)" />
      <path d="M5 39V21l11-5v23z" fill="var(--theme-primary-hover)" />
      <path d="M32 39V16l11 5v18z" fill="var(--theme-primary)" />
      <path d="M15 39V11l9-5 9 5v28z" fill="var(--theme-surface)" />
      <path d="M24 6l9 5v28h-4V13z" fill="var(--theme-surface-tint)" />
      <path d="M21 13h6v3h3v5h-3v3h-6v-3h-3v-5h3z" fill="var(--theme-primary-hover)" />
      <g fill="var(--theme-primary-hover)">
        <path d="M18 27h4v4h-4zm8 0h4v4h-4zm-8 7h4v4h-4zm8 0h4v4h-4z" />
        <path d="M8 23h3v4H8zm4-2h2v4h-2zm-4 9h3v4H8zm27-9h3v4h-3zm4 2h2v4h-2zm-4 7h3v4h-3z" />
      </g>
      <path d="M22 33h4v6h-4z" fill="var(--theme-body)" />
      <path d="M5 39h38" stroke="var(--theme-primary-hover)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
