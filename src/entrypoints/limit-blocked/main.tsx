import { readBlockPageParameters } from '@/core/limits/block-page-address';
import { LimitBlockedPage } from '@/ui/features/limit-blocked/LimitBlockedPage';
import { mountPage } from '@/ui/mount';

// Unlisted page: the background redirects a tab here with the limit id (and the original address,
// which this version does not use yet) in the query string. Nothing from it is stored.
const { limitId } = readBlockPageParameters(window.location.search);
mountPage(<LimitBlockedPage limitId={limitId} />);
