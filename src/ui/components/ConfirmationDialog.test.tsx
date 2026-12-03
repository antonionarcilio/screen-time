import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { ConfirmationDialog } from './ConfirmationDialog';

function renderDialog() {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmationDialog
      title="Delete everything?"
      confirmLabel="Yes, delete"
      cancelLabel="Cancel"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>It cannot be undone.</p>
    </ConfirmationDialog>,
  );
  return { onConfirm, onCancel };
}

describe('ConfirmationDialog', () => {
  it('is a dialog named by its title and shows its content', () => {
    renderDialog();
    expect(screen.getByRole('dialog', { name: 'Delete everything?' })).toBeInTheDocument();
    expect(screen.getByText('It cannot be undone.')).toBeInTheDocument();
  });

  it('confirms only through the confirm button', async () => {
    const { onConfirm, onCancel } = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it.each(['cancel button', 'Escape'])('cancels with the %s', async (way) => {
    const { onConfirm, onCancel } = renderDialog();
    if (way === 'Escape') await userEvent.keyboard('{Escape}');
    else await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
