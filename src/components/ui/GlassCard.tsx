import type { ReactElement, ReactNode } from 'react';

interface Props { readonly title: string; readonly children: ReactNode }

/** Frosted card with a heading. @param props title and content @returns section */
export function GlassCard({ title, children }: Props): ReactElement {
  return (<section className="glass" aria-label={title}><h2>{title}</h2>{children}</section>);
}
