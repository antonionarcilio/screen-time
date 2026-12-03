import { render, screen } from '@testing-library/react';
import { SectionHeaderActions, SectionHeaderSlotContext } from './SectionHeaderActions';

describe('SectionHeaderActions', () => {
  it('renders in place when no header surrounds it', () => {
    render(<SectionHeaderActions>action</SectionHeaderActions>);
    expect(screen.getByText('action')).toBeInTheDocument();
  });

  it('renders inside the header slot when there is one', () => {
    const slot = document.createElement('div');
    document.body.append(slot);
    render(
      <SectionHeaderSlotContext.Provider value={slot}>
        <SectionHeaderActions>action</SectionHeaderActions>
      </SectionHeaderSlotContext.Provider>,
    );
    expect(slot).toHaveTextContent('action');
  });

  it('renders nothing while the slot is not mounted yet', () => {
    render(
      <SectionHeaderSlotContext.Provider value={null}>
        <SectionHeaderActions>action</SectionHeaderActions>
      </SectionHeaderSlotContext.Provider>,
    );
    expect(screen.queryByText('action')).not.toBeInTheDocument();
  });
});
