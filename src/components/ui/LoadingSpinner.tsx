export function LoadingSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="spinner" aria-live="polite">
      {label}
    </div>
  );
}
