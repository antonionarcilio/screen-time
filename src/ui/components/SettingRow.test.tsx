import { render, screen } from '@testing-library/react';
import { SettingRow } from './SettingRow';

describe('SettingRow', () => {
  it('renders title, description and the action control', () => {
    render(
      <SettingRow title="Incognito" description="Count private windows">
        <button>toggle</button>
      </SettingRow>,
    );
    expect(screen.getByText('Incognito')).toBeInTheDocument();
    expect(screen.getByText('Count private windows')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'toggle' })).toBeInTheDocument();
  });

  it('works without description or action', () => {
    render(<SettingRow title="Only title" />);
    expect(screen.getByText('Only title')).toBeInTheDocument();
  });
});
