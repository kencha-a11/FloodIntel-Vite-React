import type { ReactNode } from 'react';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string[] | string | null;
  children: ReactNode;
}) {
  const errs = error == null ? [] : Array.isArray(error) ? error : [error];
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {errs.length > 0 && (
        <div className="field-error">
          {errs.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>
      )}
    </div>
  );
}
