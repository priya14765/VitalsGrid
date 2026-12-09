import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
interface Props { readonly open: boolean; readonly title: string; readonly onClose: () => void; readonly children: ReactNode }

function trapFocus(e: KeyboardEvent, node: HTMLElement): void {
  const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/** Modal drawer with focus trap, Escape to close and focus restoration. @param props open state, title, close handler, content @returns dialog or null */
export function AccessibleDrawer({ open, title, onClose, children }: Props): ReactElement | null {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const node = ref.current;
    node?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'Tab' && node) trapFocus(e, node);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (<div className="overlay" onClick={onClose}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="drawer" onClick={(e) => e.stopPropagation()}>{children}</div></div>);
}
