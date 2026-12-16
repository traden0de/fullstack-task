import { useState } from 'react';
import type { RefObject } from 'react';
import { StaleTaskError, errorMessage } from '../../apiErrors';

export interface Actions {
    fallbackFocus: RefObject<HTMLElement | null>;
    close: () => void;
    onConflict: () => void;
}

export function useTaskError({ close, onConflict }: Pick<Actions, 'close' | 'onConflict'>) {
    const [stale, setStale] = useState(false);
    const [error, setError] = useState('');
    function fail(reason: unknown) {
        setStale(reason instanceof StaleTaskError);
        setError(errorMessage(reason));
    }
    return { stale, error, setError, fail, dismiss: stale ? onConflict : close };
}
