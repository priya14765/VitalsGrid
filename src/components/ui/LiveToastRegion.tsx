import type { ReactElement } from 'react';

/** Polite live region for confirmations. @param props message to announce @returns status element */
export function LiveToastRegion({ message }: { readonly message: string }): ReactElement {
  return <div className="toast" role="status" aria-live="polite">{message}</div>;
}
