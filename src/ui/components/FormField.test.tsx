import { render, screen } from '@testing-library/react';
import { FormField } from './FormField';

function renderField(props: {
  hint?: string;
  error?: string;
  className?: string;
  labelClassName?: string;
}) {
  render(
    <FormField label="Name" {...props}>
      {(control) => <input {...control} />}
    </FormField>,
  );
}

describe('FormField', () => {
  it('labels the control and describes it with the hint', () => {
    renderField({ hint: 'Shown in lists' });
    const input = screen.getByLabelText('Name');
    expect(input).toHaveAccessibleDescription('Shown in lists');
    expect(input).toBeValid();
  });

  it('shows the error instead of the hint and marks the control invalid', () => {
    renderField({ hint: 'Shown in lists', error: 'Required' });
    expect(screen.getByLabelText('Name')).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.queryByText('Shown in lists')).not.toBeInTheDocument();
  });

  it('lets the caller size the field and restyle its label', () => {
    renderField({ className: 'w-[140px]', labelClassName: 'font-normal' });
    expect(screen.getByLabelText('Name').closest('[data-slot="form-field"]')).toHaveClass(
      'w-[140px]',
    );
    expect(screen.getByText('Name')).toHaveClass('font-normal');
  });
});
