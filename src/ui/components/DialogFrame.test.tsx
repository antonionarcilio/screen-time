import { render, screen } from '@testing-library/react';
import { DialogFrame } from './DialogFrame';

describe('DialogFrame', () => {
  it('names the dialog with its title, describes it and shows the body', () => {
    render(
      <DialogFrame open onOpenChange={() => {}} title="Edit limit" description="Adjust the time.">
        <p>Body</p>
      </DialogFrame>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Edit limit' });
    expect(dialog).toHaveAccessibleDescription('Adjust the time.');
    expect(dialog).toHaveTextContent('Body');
  });

  it('renders nothing while closed', () => {
    render(
      <DialogFrame open={false} onOpenChange={() => {}} title="Edit" description="...">
        <p>Body</p>
      </DialogFrame>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
