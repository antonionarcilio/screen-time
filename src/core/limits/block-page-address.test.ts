import { buildBlockPageQuery, readBlockPageParameters } from './block-page-address';

describe('block page address', () => {
  it('carries the limit id and the original address, and reads them back', () => {
    const original = 'https://facebook.com/home?ref=a&b=c#top';
    const query = buildBlockPageQuery('limit-1', original);

    expect(readBlockPageParameters(query)).toEqual({
      limitId: 'limit-1',
      originalAddress: original,
    });
  });

  it('reads missing parameters as null', () => {
    expect(readBlockPageParameters('')).toEqual({ limitId: null, originalAddress: null });
  });
});
