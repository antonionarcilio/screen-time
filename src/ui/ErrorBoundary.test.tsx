import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { installEnglishTranslations } from '@/testing/install-translations';
import { ErrorBoundary } from './ErrorBoundary';

// Whether the child below throws; flipped by a test to simulate the cause going away.
let shouldThrow = true;

function Fragile() {
  if (shouldThrow) throw new Error('Invalid weekday: got Time, expected an integer from 0 to 6');
  return <p>All good</p>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    installEnglishTranslations();
    shouldThrow = true;
    // React and the boundary both log the caught error; keep the test output readable.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows the error and a reload action instead of a blank page at the page root', async () => {
    const onReload = vi.fn();
    render(
      <ErrorBoundary recovery="reload" onReload={onReload}>
        <Fragile />
      </ErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong');
    expect(alert).toHaveTextContent('Invalid weekday: got Time');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reload page' }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('recovers with Try again once the cause is gone', async () => {
    render(
      <ErrorBoundary recovery="retry">
        <Fragile />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    shouldThrow = false;
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('All good')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('logs the error with its component stack', () => {
    render(
      <ErrorBoundary recovery="retry">
        <Fragile />
      </ErrorBoundary>,
    );

    expect(console.error).toHaveBeenCalledWith(
      'Render error caught by ErrorBoundary:',
      expect.objectContaining({ message: expect.stringContaining('Invalid weekday') }),
      expect.stringContaining('Fragile'),
    );
  });

  it('shows text for a thrown value that is not an Error', () => {
    function ThrowsString(): never {
      throw 'plain string';
    }
    render(
      <ErrorBoundary recovery="retry">
        <ThrowsString />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('plain string');
  });
});
