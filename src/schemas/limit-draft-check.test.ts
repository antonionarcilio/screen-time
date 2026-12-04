import { checkLimitDraft, type TypedLimit } from './limit-draft-check';

const typed: TypedLimit = {
  target: { kind: 'rule', id: 'rule-1' },
  allowanceText: '60',
  mode: 'soft',
  extraText: '5',
  warningText: '5',
  enabled: true,
};

describe('checkLimitDraft warning minutes', () => {
  it('keeps the typed warning minutes in the draft', () => {
    expect(checkLimitDraft(typed, [])).toMatchObject({
      success: true,
      draft: { warningMinutes: 5 },
    });
  });

  it('leaves them out when the field is blank, keeping the default 80% warning', () => {
    const check = checkLimitDraft({ ...typed, warningText: '  ' }, []);
    expect(check.success && 'warningMinutes' in check.draft).toBe(false);
  });

  it.each(['0', '1.5', 'abc', '1441'])('rejects "%s" as invalid', (warningText) => {
    expect(checkLimitDraft({ ...typed, warningText }, [])).toEqual({
      success: false,
      problems: { warning: 'invalid' },
    });
  });

  it('rejects minutes that are not below the allowance', () => {
    expect(checkLimitDraft({ ...typed, warningText: '60' }, [])).toEqual({
      success: false,
      problems: { warning: 'not-below-allowance' },
    });
  });
});
