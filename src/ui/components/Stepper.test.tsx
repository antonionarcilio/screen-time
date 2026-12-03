import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Stepper } from './Stepper';

const LABELS = { decrementLabel: 'Less', incrementLabel: 'More' };

describe('Stepper', () => {
  it('shows the current value between the two buttons', () => {
    render(<Stepper value={5} onChange={() => {}} {...LABELS} />);
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('reports value minus one and plus one', async () => {
    const onChange = vi.fn();
    render(<Stepper value={5} onChange={onChange} {...LABELS} />);
    await userEvent.click(screen.getByRole('button', { name: 'Less' }));
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onChange.mock.calls).toEqual([[4], [6]]);
  });

  it('moves by the given step', async () => {
    const onChange = vi.fn();
    render(<Stepper value={30} step={15} onChange={onChange} {...LABELS} />);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onChange).toHaveBeenCalledWith(45);
  });

  it('disables minus at the minimum and plus at the maximum', () => {
    const { rerender } = render(
      <Stepper value={1} min={1} max={9} onChange={() => {}} {...LABELS} />,
    );
    expect(screen.getByRole('button', { name: 'Less' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'More' })).toBeEnabled();
    rerender(<Stepper value={9} min={1} max={9} onChange={() => {}} {...LABELS} />);
    expect(screen.getByRole('button', { name: 'Less' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'More' })).toBeDisabled();
  });

  it('never reports a value past a bound when the step overshoots', async () => {
    const onChange = vi.fn();
    render(<Stepper value={8} min={0} max={10} step={5} onChange={onChange} {...LABELS} />);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it('formats the displayed value', () => {
    render(<Stepper value={90} onChange={() => {}} formatValue={(v) => `${v} min`} {...LABELS} />);
    expect(screen.getByText('90 min')).toBeInTheDocument();
  });
});
