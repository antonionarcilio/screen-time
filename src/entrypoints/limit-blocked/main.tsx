import { readBlockPageParameters } from '@/core/limits/block-page-address';
import { LimitBlockedPage } from '@/ui/features/limit-blocked/LimitBlockedPage';
import { mountPage } from '@/ui/mount';

// Unlisted page: the background redirects a tab here with the limit id and the original address
// in the query string. The address is used to return after an exit and is never stored.
const { limitId, originalAddress } = readBlockPageParameters(window.location.search);
mountPage(<LimitBlockedPage limitId={limitId} originalAddress={originalAddress} />);
