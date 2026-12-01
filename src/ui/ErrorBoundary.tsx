import { Component, type ErrorInfo, type ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** "reload" for a page root (the whole page is gone), "retry" to re-render just one section. */
  recovery: 'retry' | 'reload';
  /** Reloads the page; injectable because jsdom cannot reload. */
  onReload?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

// Anything can be thrown, but the message shown to the user must always be text.
function toError(thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(String(thrown));
}

function ErrorFallback(props: { error: Error; actionMessageName: string; onAction: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border p-4">
      <h2 className="font-semibold">{translate('errorBoundaryTitle')}</h2>
      <p className="text-muted-foreground text-sm">
        {translate('errorBoundaryBody', [props.error.message])}
      </p>
      <Button variant="outline" onClick={props.onAction}>
        {translate(props.actionMessageName)}
      </Button>
    </div>
  );
}

/**
 * Keeps a render error from unmounting the whole React tree, which left the page blank (black in
 * the dark theme): shows the error and a way to recover instead. Needs a class component, since
 * React has no hook for catching render errors.
 *
 * @example <ErrorBoundary recovery="retry"><ReportsSection /></ErrorBoundary>
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(thrown: unknown): ErrorBoundaryState {
    return { error: toError(thrown) };
  }

  override componentDidCatch(thrown: unknown, info: ErrorInfo): void {
    console.error('Render error caught by ErrorBoundary:', thrown, info.componentStack);
  }

  private readonly recover = (): void => {
    if (this.props.recovery === 'reload') return (this.props.onReload ?? reloadPage)();
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (error === null) return this.props.children;
    const isReload = this.props.recovery === 'reload';
    const actionMessageName = isReload ? 'errorBoundaryReload' : 'errorBoundaryRetry';
    return (
      <ErrorFallback error={error} actionMessageName={actionMessageName} onAction={this.recover} />
    );
  }
}

function reloadPage(): void {
  window.location.reload();
}
