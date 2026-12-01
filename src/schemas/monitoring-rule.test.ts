import { monitoringRuleListSchema, monitoringRuleSchema } from './monitoring-rule';
import { checkMonitoringRuleDraft } from './monitoring-rule-draft-check';
import { parseOrThrow } from './parse-or-throw';

const facebook = {
  id: 'rule-1',
  hostnamePattern: 'facebook.com',
  displayName: 'Facebook',
  enabled: true,
};

describe('monitoringRuleSchema', () => {
  it('normalizes the hostname pattern and trims the display name', () => {
    const rule = parseOrThrow(
      monitoringRuleSchema,
      { ...facebook, hostnamePattern: ' WWW.Facebook.com ', displayName: '  Facebook ' },
      'rule',
    );
    expect(rule).toEqual(facebook);
  });

  it('rejects an invalid hostname naming the value and the expected shape', () => {
    const attempt = () =>
      parseOrThrow(
        monitoringRuleSchema,
        { ...facebook, hostnamePattern: 'https://facebook.com/x' },
        'rule',
      );
    expect(attempt).toThrow('got "https://facebook.com/x"');
    expect(attempt).toThrow('expected a hostname like "facebook.com"');
  });

  it('rejects an empty display name and a non-boolean flag naming the value', () => {
    expect(() =>
      parseOrThrow(monitoringRuleSchema, { ...facebook, displayName: '   ' }, 'rule'),
    ).toThrow('Invalid display name: got "   "');
    expect(() =>
      parseOrThrow(monitoringRuleSchema, { ...facebook, enabled: 'yes' }, 'rule'),
    ).toThrow('got "yes", expected true or false');
  });
});

describe('monitoringRuleListSchema', () => {
  it('rejects a duplicate hostname pattern naming the value', () => {
    const rules = [facebook, { ...facebook, id: 'rule-2', hostnamePattern: 'www.facebook.com' }];
    expect(() => parseOrThrow(monitoringRuleListSchema, rules, 'rules')).toThrow(
      'Duplicate monitoring rule: got "facebook.com", expected a hostname pattern that is not already monitored',
    );
  });

  it('rejects a duplicate id naming the value', () => {
    const rules = [facebook, { ...facebook, hostnamePattern: 'youtube.com' }];
    expect(() => parseOrThrow(monitoringRuleListSchema, rules, 'rules')).toThrow('got "rule-1"');
  });

  it('rejects a value that is not a list', () => {
    expect(() => parseOrThrow(monitoringRuleListSchema, { facebook }, 'rules')).toThrow(
      'Invalid rules',
    );
  });
});

describe('checkMonitoringRuleDraft', () => {
  const typed = { hostnamePattern: 'youtube.com', displayName: 'YouTube', enabled: true };

  it('accepts a valid new rule and returns it normalized', () => {
    const check = checkMonitoringRuleDraft({ ...typed, hostnamePattern: 'WWW.YouTube.com' }, [
      facebook,
    ]);
    expect(check).toEqual({ success: true, draft: typed });
  });

  it('reports a duplicate, but not against the rule being edited', () => {
    const duplicate = { ...typed, hostnamePattern: 'm.facebook.com' };
    expect(
      checkMonitoringRuleDraft({ ...duplicate, hostnamePattern: 'www.facebook.com' }, [facebook]),
    ).toEqual({
      success: false,
      problems: { hostnamePattern: 'duplicate' },
    });
    expect(
      checkMonitoringRuleDraft({ ...typed, hostnamePattern: 'facebook.com' }, [facebook], 'rule-1')
        .success,
    ).toBe(true);
  });

  it('reports every wrong field at once', () => {
    expect(
      checkMonitoringRuleDraft({ hostnamePattern: 'nope', displayName: ' ', enabled: true }, []),
    ).toEqual({
      success: false,
      problems: { hostnamePattern: 'invalid', displayName: 'invalid' },
    });
  });
});
