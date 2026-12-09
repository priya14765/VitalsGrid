import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { ViewId } from '../layout/SidebarNav';

interface Step { readonly view: ViewId; readonly target: string; readonly title: string; readonly text: string }
const STEPS: readonly Step[] = [
  { view: 'dashboard', target: '[data-tour="dashboard-kpis"]', title: 'Live risk indicators', text: 'These cards summarize tracked medicines, stockout risks, upcoming expiries, and suggested transfers. Select a card to open its details.' },
  { view: 'dashboard', target: '[data-tour="ai-recommendation"]', title: 'Explainable transfer recommendation', text: 'Review the urgent medicine, origin, destination, quantity, and match score. Choose View plan to inspect the safety checks and explanation before dispatch.' },
  { view: 'timemachine', target: '[data-tour="time-machine-scrubber"]', title: 'Explore the timeline', text: 'Move the day slider to compare projected stockout and expiry outcomes at different points in the next two weeks.' },
  { view: 'timemachine', target: '[data-tour="time-machine-maps"]', title: 'Compare network outcomes', text: 'These maps show facility risk if no action is taken versus following the proposed plan.' },
  { view: 'timemachine', target: '[data-tour="crisis-matrix"]', title: 'Test crisis resilience', text: 'Compare four stress scenarios, with and without the AI plan. The final column flags orders that may arrive too late.' },
  { view: 'studio', target: '[aria-label="Workspace Studio"]', title: 'Bring your own data', text: 'Edit the workspace details or open the CSV tab to paste or upload inventory. Apply changes to recalculate the workspace.' },
];
interface Props { readonly onNavigate: (v: ViewId) => void; readonly onClose: () => void }

/** Six-step evaluator tour that switches views and spotlights the active section. @param props navigation and close handlers @returns tour region */
export function GuidedTourOverlay({ onNavigate, onClose }: Props): ReactElement {
  const [i, setI] = useState(0);
  const [placement, setPlacement] = useState<'bottom' | 'left' | 'side' | 'top'>('bottom');
  const tourRef = useRef<HTMLElement>(null);
  const step = STEPS[i];
  useEffect(() => { if (step) onNavigate(step.view); }, [step, onNavigate]);
  useEffect(() => {
    if (!step) return;
    let target: HTMLElement | null = null;
    const timer = window.setTimeout(() => {
      target = document.querySelector<HTMLElement>(step.target);
      if (!target) return;
      target.classList.add('tour-spotlight');
      target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
      const targetRect = target.getBoundingClientRect();
      const tourHeight = tourRef.current?.getBoundingClientRect().height ?? 0;
      const rightClearance = window.innerWidth - targetRect.right;
      if (window.innerWidth >= 1100 && rightClearance >= 330) {
        setPlacement('side');
        return;
      }
      const mobileNavSpace = window.matchMedia('(max-width: 560px)').matches ? 84 : 24;
      const safeBottom = window.innerHeight - tourHeight - mobileNavSpace - 16;
      if (targetRect.top >= tourHeight + 24) {
        setPlacement('top');
        return;
      }
      if (targetRect.bottom <= safeBottom) {
        setPlacement('bottom');
        return;
      }
      if (targetRect.left >= 200) {
        setPlacement('left');
        return;
      }
      const topOverlap = Math.max(0, tourHeight + 24 - targetRect.top);
      const bottomOverlap = Math.max(0, targetRect.bottom - safeBottom);
      if (topOverlap <= bottomOverlap) {
        setPlacement('top');
      } else {
        setPlacement('bottom');
        window.scrollBy({ top: bottomOverlap + 12, behavior: 'auto' });
      }
    }, 120);
    return () => {
      window.clearTimeout(timer);
      target?.classList.remove('tour-spotlight');
    };
  }, [step]);
  useEffect(() => {
    const exitOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', exitOnEscape);
    return () => window.removeEventListener('keydown', exitOnEscape);
  }, [onClose]);
  const last = i >= STEPS.length - 1;
  return (<section ref={tourRef} className={`glass tour tour-${placement}`} role="region" aria-label="Guided tour" aria-live="polite" aria-atomic="true">
    <div className="tour-progress"><span>DOSEGUARD QUICK TOUR</span><span>{i + 1} / {STEPS.length}</span></div>
    <strong className="tour-title">Step {i + 1}: {step?.title}</strong><p>{step?.text}</p>
    <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Back</button>{' '}
    <button className="primary" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Finish' : 'Next'}</button>{' '}
    <button onClick={onClose}>Exit</button></section>);
}
