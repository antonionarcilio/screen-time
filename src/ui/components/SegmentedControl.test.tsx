import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
];

describe('SegmentedControl', () => {
  it('marks only the chosen option as pressed', () => {
    render(<SegmentedControl label="Range" value="week" options={options} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Week' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Day' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports the value of the clicked option inside a named group', async () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="Range" value="week" options={options} onChange={onChange} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Day' }));
    expect(onChange).toHaveBeenCalledWith('day');
    expect(screen.getByRole('group', { name: 'Range' })).toBeInTheDocument();
  });
});
