import { useState } from 'react';
import { resolveReturnAddress } from '@/core/limits/return-address';
import { localDayOf } from '@/core/reporting/time-zone-days';
import type { LimitOverrideKind } from '@/schemas/limit-override';
import { recordLimitOverride } from '@/storage/limit-override-repository';
import type { BlockingLimit } from './find-blocking-limit';

export interface LimitExitContext {
  blocking: BlockingLimit;
  /** From the block page address; read, validated and used, never stored. */
  originalAddress: string | null;
  readNow: () => number;
  timeZone: string;
  navigate: (address: string) => void;
}

export interface LimitExit {
  choose: (kind: LimitOverrideKind) => void;
  pending: boolean;
  failure: string | null;
}

/**
 * Takes a soft exit: records the override for today, then sends the tab back to the original
 * page (or the site's home page when the address is not a valid web address). The override is
 * written first so the tab is not blocked again the moment it loads.
 */
export function useLimitExit(context: LimitExitContext): LimitExit {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const choose = (kind: LimitOverrideKind) => {
    setPending(true);
    setFailure(null);
    const day = localDayOf(context.readNow(), context.timeZone);
    recordLimitOverride({ limitId: context.blocking.limit.id, day, kind }).then(
      () => returnToPage(context),
      (error: Error) => {
        setFailure(error.message);
        setPending(false);
      },
    );
  };
  return { choose, pending, failure };
}

function returnToPage(context: LimitExitContext): void {
  const address = resolveReturnAddress(context.originalAddress, context.blocking.blockedHostname);
  if (address !== null) context.navigate(address);
}
