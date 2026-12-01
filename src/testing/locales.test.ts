import englishMessages from '../../public/_locales/en/messages.json';
import portugueseMessages from '../../public/_locales/pt_BR/messages.json';

describe('locales', () => {
  it('define exactly the same message keys in en and pt_BR', () => {
    expect(Object.keys(portugueseMessages).sort()).toEqual(Object.keys(englishMessages).sort());
  });
});
