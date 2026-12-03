import { render, screen } from '@testing-library/react';
import { TagIcon } from 'lucide-react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('shows the title, the description and the action', () => {
    render(
      <EmptyState icon={TagIcon} title="Nothing here" description="Create one to start.">
        <button type="button">Create</button>
      </EmptyState>,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Create one to start.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });
});
