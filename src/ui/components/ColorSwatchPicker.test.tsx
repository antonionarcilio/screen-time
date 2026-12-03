import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { ColorSwatchPicker } from './ColorSwatchPicker';

beforeEach(stubResizeObserver);

const COLORS = ['#16724e', '#d67606', '#4fb6f0'];

function renderPicker(onChange = vi.fn()) {
  render(<ColorSwatchPicker label="Color" colors={COLORS} value="#d67606" onChange={onChange} />);
  return onChange;
}

describe('ColorSwatchPicker', () => {
  it('exposes the swatches as a labelled radio group with the current color checked', () => {
    renderPicker();
    expect(screen.getByRole('radiogroup', { name: 'Color' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '#d67606' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '#16724e' })).not.toBeChecked();
  });

  it('reports the color of the clicked swatch', async () => {
    const onChange = renderPicker();
    await userEvent.setup().click(screen.getByRole('radio', { name: '#4fb6f0' }));
    expect(onChange).toHaveBeenCalledWith('#4fb6f0');
  });

  it('shows a current color that is not in the palette as an extra checked swatch', () => {
    render(<ColorSwatchPicker label="Color" colors={COLORS} value="#123456" onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: '#123456' })).toBeChecked();
    expect(screen.getAllByRole('radio')).toHaveLength(COLORS.length + 1);
  });
});
