import { render, screen } from '@testing-library/react';
import { SectionCard } from './SectionCard';

describe('SectionCard', () => {
  it('renders title, description and body', () => {
    render(
      <SectionCard title="Limits" description="Daily time per site">
        <p>body content</p>
      </SectionCard>,
    );
    expect(screen.getByRole('heading', { name: 'Limits' })).toBeInTheDocument();
    expect(screen.getByText('Daily time per site')).toBeInTheDocument();
    expect(screen.getByText('body content')).toBeInTheDocument();
  });

  it('omits the description when none is given', () => {
    render(<SectionCard title="Limits">body</SectionCard>);
    expect(screen.queryByTestId('section-card-description')).not.toBeInTheDocument();
  });
});
