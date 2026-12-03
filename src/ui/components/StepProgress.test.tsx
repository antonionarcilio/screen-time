import { render, screen } from '@testing-library/react';
import { StepProgress } from './StepProgress';

describe('StepProgress', () => {
  it('shows the label and exposes the step as a progressbar', () => {
    render(<StepProgress current={2} total={4} label="Step 2 of 4" />);
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
  });

  it('fills as many bars as the current step', () => {
    const { container } = render(<StepProgress current={3} total={4} label="Step 3 of 4" />);
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-filled="false"]')).toHaveLength(1);
  });
});
