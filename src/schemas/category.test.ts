import { categoryDraftSchema, categoryListSchema } from './category';
import { checkCategoryDraft } from './category-draft-check';
import { monitoringRuleSchema } from './monitoring-rule';
import { parseOrThrow } from './parse-or-throw';

describe('category schema', () => {
  it('trims the name and lowercases the color', () => {
    expect(categoryDraftSchema.parse({ name: '  Work ', color: '#4F46E5' })).toEqual({
      name: 'Work',
      color: '#4f46e5',
    });
  });

  it.each(['', '   ', 'x'.repeat(41)])('rejects the name %j naming the value and shape', (name) => {
    expect(() => parseOrThrow(categoryDraftSchema, { name, color: '#4f46e5' }, 'category')).toThrow(
      `Invalid category name: got ${JSON.stringify(name)}, expected a string of 1 to 40 characters`,
    );
  });

  it.each(['red', '#fff', '4f46e5', '#gggggg'])(
    'rejects the color %j naming the value and shape',
    (color) => {
      expect(() => parseOrThrow(categoryDraftSchema, { name: 'Work', color }, 'category')).toThrow(
        `Invalid category color: got ${JSON.stringify(color)}, expected a hex color like "#4f46e5"`,
      );
    },
  );

  it('rejects a duplicate name ignoring case', () => {
    const list = [
      { id: 'a', name: 'Work', color: '#4f46e5' },
      { id: 'b', name: 'work', color: '#dc2626' },
    ];
    expect(() => parseOrThrow(categoryListSchema, list, 'categories')).toThrow(
      'Duplicate category name: got "work"',
    );
  });

  it('reports which draft field is wrong and why', () => {
    const existing = [{ id: 'a', name: 'Work', color: '#4f46e5' }];
    expect(checkCategoryDraft({ name: ' WORK', color: 'blue' }, existing)).toEqual({
      success: false,
      problems: { name: 'duplicate', color: 'invalid' },
    });
    expect(checkCategoryDraft({ name: 'Work', color: '#4f46e5' }, existing, 'a').success).toBe(
      true,
    );
  });
});

describe('monitoring rule category reference', () => {
  const stored = {
    id: 'r',
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
  };

  it('accepts rules stored without a category', () => {
    expect(monitoringRuleSchema.parse(stored)).toEqual(stored);
  });

  it('accepts a category reference and rejects an empty one naming the value', () => {
    expect(monitoringRuleSchema.parse({ ...stored, categoryId: 'c1' }).categoryId).toBe('c1');
    expect(() => parseOrThrow(monitoringRuleSchema, { ...stored, categoryId: '' }, 'rule')).toThrow(
      'Invalid category reference: got ""',
    );
  });
});
