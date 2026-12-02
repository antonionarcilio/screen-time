import { act, renderHook } from '@testing-library/react';
import { isDimmed, useToggleSelection } from './use-toggle-selection';

describe('useToggleSelection', () => {
  it('selects a key, clears it when picked again and clears on demand', () => {
    const { result } = renderHook(() => useToggleSelection(['a', 'b']));
    act(() => result.current.toggle('a'));
    expect(result.current.selectedKey).toBe('a');
    act(() => result.current.toggle('b'));
    expect(result.current.selectedKey).toBe('b');
    act(() => result.current.toggle('b'));
    expect(result.current.selectedKey).toBeNull();
    act(() => result.current.toggle('a'));
    act(() => result.current.clear());
    expect(result.current.selectedKey).toBeNull();
  });

  it('drops a selection whose key disappeared and does not bring it back', () => {
    const { result, rerender } = renderHook(({ keys }) => useToggleSelection(keys), {
      initialProps: { keys: ['a', 'b'] },
    });
    act(() => result.current.toggle('a'));
    rerender({ keys: ['b'] });
    expect(result.current.selectedKey).toBeNull();
    rerender({ keys: ['a', 'b'] });
    expect(result.current.selectedKey).toBeNull();
  });
});

describe('isDimmed', () => {
  it('dims everything but the selected key, and nothing without a selection', () => {
    expect(isDimmed(null, 'a')).toBe(false);
    expect(isDimmed('a', 'a')).toBe(false);
    expect(isDimmed('a', 'b')).toBe(true);
  });
});
