import type { VariationDelta } from '@/core/observation/observed-variation';
import { translate } from '@/platform/translate';

/**
 * The badge text of a change against the previous period: "novo", "↑ 40%", "↓ 12%" or "0%".
 *
 * @example translateVariationDelta({ kind: 'up', percent: 40 }) // '↑ 40%'
 */
export function translateVariationDelta(delta: VariationDelta): string {
  switch (delta.kind) {
    case 'new':
      return translate('discoverDeltaNew');
    case 'up':
      return translate('discoverDeltaUp', [String(delta.percent)]);
    case 'down':
      return translate('discoverDeltaDown', [String(delta.percent)]);
    case 'flat':
      return translate('discoverDeltaFlat');
  }
}
