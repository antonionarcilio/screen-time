import { render, screen } from '@testing-library/react';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { PlaceholderPage } from './PlaceholderPage';

describe('PlaceholderPage', () => {
  it('renders the translated title and body', () => {
    const messages: Record<string, string> = { greetingTitle: 'Hello', greetingBody: 'World' };
    fakeBrowser.i18n.getMessage = ((name: string) => messages[name] ?? '') as never;

    render(<PlaceholderPage titleMessageName="greetingTitle" bodyMessageName="greetingBody" />);

    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('World')).toBeInTheDocument();
  });
});
