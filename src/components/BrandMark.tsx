/** FitCarry mark: a sun resting on a horizon line, the load the system has to carry. Decorative unless labelled. */
export function BrandMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d="M10 28a14 14 0 0 1 28 0Z" fill="var(--color-sun)" />
      <path d="M4 33h40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M14 40h20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}
