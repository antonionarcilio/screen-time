import { render, screen } from '@testing-library/react';
import { Stat } from './Stat';

describe('Stat', () => {
  it('shows the label above the value', () => {
    render(<Stat label="Today" value="1 h 24 min" />);
    const label = screen.getByText('Today');
    const value = screen.getByText('1 h 24 min');
    expect(label.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('associates the value with its label for assistive technology', () => {
    render(<Stat label="Today" value="1 h 24 min" />);
    expect(screen.getByRole('group', { name: 'Today' })).toHaveTextContent('1 h 24 min');
  });
});
