import { describe, expect, it } from 'vitest';
import stylesheet from './globals.css?raw';

function extractBlock(selector: string): string {
  const start = stylesheet.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`Block "${selector}" not found in globals.css`);
  const end = stylesheet.indexOf('\n}', start);
  return stylesheet.slice(start, end);
}

function readVariables(selector: string): Map<string, string> {
  const variables = new Map<string, string>();
  for (const match of extractBlock(selector).matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    const [, name = '', value = ''] = match;
    variables.set(name, value.trim());
  }
  return variables;
}

function channelToLinear(channel: number): number {
  const scaled = channel / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`Expected a #RRGGBB color, got "${hex}"`);
  const [red, green, blue] = [1, 3, 5].map((index) =>
    channelToLinear(parseInt(hex.slice(index, index + 2), 16)),
  );
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

/** WCAG 2.x contrast ratio between two #RRGGBB colors. */
function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

const shadcnTokens = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'primary',
  'primary-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'muted',
  'muted-foreground',
  'border',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'sidebar',
];
const prumoTokens = [
  'feedback-warning-bg',
  'feedback-warning-surface',
  'feedback-warning-text',
  'feedback-warning-text-strong',
  'feedback-danger-bg',
  'feedback-danger-surface',
  'feedback-danger-border',
  'feedback-danger-text',
  'feedback-success',
  'feedback-success-soft',
  'category-green',
  'category-amber',
  'category-blue',
  'category-rose',
  'category-olive',
  'category-teal',
  'category-slate',
  'category-deep',
  'category-purple',
  'category-pink',
  'category-lime',
  'heat-1',
  'heat-2',
  'heat-3',
  'heat-4',
  'heat-5',
  'heat-6',
  'chart-ordinal-1',
  'chart-ordinal-2',
  'chart-ordinal-3',
  'chart-neutral',
  'foreground-inverse',
];
const contrastPairs: Array<[string, string]> = [
  ['foreground', 'background'],
  ['muted-foreground', 'background'],
  ['primary-foreground', 'primary'],
  ['feedback-warning-text-strong', 'feedback-warning-bg'],
  ['feedback-danger-text', 'feedback-danger-bg'],
];

describe('globals.css design tokens', () => {
  const themes = [
    ['light', readVariables(':root')],
    ['dark', readVariables('.dark')],
  ] as const;

  describe.each(themes)('%s theme', (_themeName, variables) => {
    it.each([...shadcnTokens, ...prumoTokens])('defines --%s', (token) => {
      expect(variables.has(`--${token}`)).toBe(true);
    });

    it.each(contrastPairs)('%s on %s reaches 4.5:1', (foregroundToken, backgroundToken) => {
      const ratio = contrastRatio(
        variables.get(`--${foregroundToken}`) ?? '',
        variables.get(`--${backgroundToken}`) ?? '',
      );
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  });

  it.each(prumoTokens)('exposes %s to Tailwind through @theme inline', (token) => {
    expect(extractBlock('@theme inline')).toContain(`--color-${token}: var(--${token})`);
  });

  it('uses the Prumo radius scale of 6, 8 and 10 pixels', () => {
    const theme = extractBlock('@theme inline');
    expect(readVariables(':root').get('--radius')).toBe('10px');
    expect(theme).toContain('--radius-md: calc(var(--radius) - 2px)');
    expect(theme).toContain('--radius-sm: calc(var(--radius) - 4px)');
  });

  it('sets Plus Jakarta Sans as the sans font and loads no remote resource', () => {
    expect(extractBlock('@theme inline')).toContain("--font-sans: 'Plus Jakarta Sans Variable'");
    expect(stylesheet).not.toMatch(/https?:\/\//);
  });
});
