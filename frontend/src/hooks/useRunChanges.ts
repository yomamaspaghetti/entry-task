import React from 'react';
import {toError} from '@/utils/toError';

/** Runs each change against a todo's key, keeping that key pending and the last failure to show. */
export function useRunChanges() {
  const [failure, setFailure] = React.useState<Error | null>(null);
  const [pendingKeys, setPendingKeys] = React.useState<ReadonlySet<string>>(new Set());

  async function runChange(key: string, send: () => Promise<unknown>) {
    setFailure(null);
    setPendingKeys((previousPendingKeys) => new Set(previousPendingKeys).add(key));
    await sendCatchingFailure(send);
    setPendingKeys(
      (previousPendingKeys) =>
        new Set([...previousPendingKeys].filter((pendingKey) => pendingKey !== key))
    );
  }

  async function sendCatchingFailure(send: () => Promise<unknown>) {
    try {
      await send();
    } catch (error) {
      setFailure(toError(error));
    }
  }

  return {failure, isPending: (key: string) => pendingKeys.has(key), runChange};
}
