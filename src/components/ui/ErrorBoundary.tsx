import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from '../../constants/clinicalRules';

interface Props { readonly children: ReactNode }
interface BoundaryState { readonly failed: boolean }

/** Catches render errors and offers a clean recovery. */
export class ErrorBoundary extends Component<Props, BoundaryState> {
  override state: BoundaryState = { failed: false };

  /** @returns state marking the failure */
  static getDerivedStateFromError(): BoundaryState { return { failed: true }; }

  private readonly reset = (): void => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore blocked storage */ }
    window.location.reload();
  };

  /** @returns fallback UI or the children */
  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (<div role="alert" className="glass" style={{ margin: 40 }}><h1>Something went wrong</h1>
      <p>The workspace hit an unexpected error. Your data is safe on this device.</p>
      <button className="primary" onClick={this.reset}>Reset workspace and reload</button></div>);
  }
}
