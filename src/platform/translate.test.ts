import { fakeBrowser } from 'wxt/testing/fake-browser';
import { translate } from './translate';

describe('translate', () => {
  it('names the missing key when the browser has no message for it', () => {
    fakeBrowser.i18n.getMessage = (() => '') as never;
    expect(() => translate('noSuchKey')).toThrow('"noSuchKey"');
  });
});
