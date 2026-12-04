import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChevronSelect } from './ChevronSelect';

describe('ChevronSelect', () => {
  it('is a labelled native select that reports the chosen value', async () => {
    const onChange = vi.fn();
    render(
      <ChevronSelect
        aria-label="Mode"
        value="soft"
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="soft">Soft</option>
        <option value="hard">Hard</option>
      </ChevronSelect>,
    );
    await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: 'Mode' }), 'hard');
    expect(onChange).toHaveBeenCalledWith('hard');
  });

  it('hides its chevron from assistive technology and keeps it out of the way of clicks', () => {
    const { container } = render(<ChevronSelect aria-label="Mode" defaultValue="" />);
    const chevron = container.querySelector('svg');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveClass('pointer-events-none');
  });
});
