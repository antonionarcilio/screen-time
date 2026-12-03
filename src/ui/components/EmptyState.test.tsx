import { render, screen } from '@testing-library/react';
import { GlobeIcon } from 'lucide-react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description and the action', () => {
    render(
      <EmptyState icon={GlobeIcon} title="No sites yet" description="Add one to start.">
        <button type="button">Add first site</button>
      </EmptyState>,
    );
    expect(screen.getByText('No sites yet')).toBeInTheDocument();
    expect(screen.getByText('Add one to start.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add first site' })).toBeInTheDocument();
  });
});
