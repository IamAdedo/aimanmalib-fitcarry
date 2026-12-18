"use client";

/** Loads the address again: the offline page stands in for any page, so trying again means reloading it. */
export function RetryButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
      {label}
    </button>
  );
}
