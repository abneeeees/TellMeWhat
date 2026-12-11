export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tmw-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d946ef" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="tmw-glow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="52" height="52" rx="16" fill="url(#tmw-bg)" />
      <rect x="6" y="6" width="52" height="52" rx="16" fill="url(#tmw-glow)" />
      <path d="M24 20.5v23l20-11.5L24 20.5z" fill="#fff" fillOpacity="0.96" />
      <path
        d="M41.5 18.5l1.2 2.7 2.8 1.1-2.8 1.2-1.2 2.8-1.1-2.8-2.9-1.2 2.9-1.1 1.1-2.7z"
        fill="#fdf4ff"
      />
      <circle cx="20.5" cy="43.5" r="2.2" fill="#f5d0fe" />
    </svg>
  );
}
