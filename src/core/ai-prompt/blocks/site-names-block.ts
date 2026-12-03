import type { PromptBlockBuilder } from '../block-signature';
import { formatMilliseconds, SEPARATOR } from '../prompt-formatting';
import { fillTemplate } from '../prompt-texts';

const MAXIMUM_SITES = 5;

/**
 * Block 8: the most used sites by name. The only block that carries site identifiers, so it is
 * left out unless the user switched it on (it is off by default) and there are sites.
 *
 * @example buildSiteNamesBlock(dataset, { ...options, includeSiteNames: true }, texts) // 'Top sites: YouTube 2h · ...'
 */
export const buildSiteNamesBlock: PromptBlockBuilder = ({ report }, options, texts) => {
  if (!options.includeSiteNames || report.sites.length === 0) return null;
  const sites = report.sites.slice(0, MAXIMUM_SITES).map((site) =>
    fillTemplate(texts.siteName, {
      name: site.displayName,
      duration: formatMilliseconds(texts, site.totalMilliseconds),
    }),
  );
  return fillTemplate(texts.siteNames, { sites: sites.join(SEPARATOR) });
};
