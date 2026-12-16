import { useState } from 'react';
import { GridInstance } from '../GridInstance';
import type { GridProps } from '../GridInstance';

export function AsyncGrid<T extends { id: number }>(props: GridProps<T>) {
    const [attempt, setAttempt] = useState(0);
    function retry() {
        props.onSelect(undefined);
        setAttempt((value) => value + 1);
    }
    return <GridInstance key={attempt} {...props} retry={retry} />;
}
