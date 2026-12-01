import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { PreferencesBoundary } from '@/ui/PreferencesBoundary';
import '@/ui/styles/globals.css';

/** Shared bootstrap for every extension page so each entrypoint stays one line. */
export function mountPage(page: ReactNode): void {
  const rootElement = document.getElementById('root');
  if (rootElement === null) {
    throw new Error('Missing element: expected <div id="root"> in the entrypoint HTML, got null');
  }
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary recovery="reload">
        <PreferencesBoundary>{page}</PreferencesBoundary>
      </ErrorBoundary>
    </StrictMode>,
  );
}
