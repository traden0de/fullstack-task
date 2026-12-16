import { useLayoutEffect, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { X } from 'lucide-react';
import styles from './DialogShell.module.css';

export function DialogShell({
    title,
    children,
    close,
    busy,
    initialFocus,
    fallbackFocus,
}: {
    title: string;
    children: ReactNode;
    close: () => void;
    busy: boolean;
    initialFocus?: string;
    fallbackFocus?: RefObject<HTMLElement | null>;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useLayoutEffect(() => {
        const opener = document.activeElement;
        const element = ref.current;
        element?.showModal();
        if (initialFocus) element?.querySelector<HTMLElement>(initialFocus)?.focus();
        return () => {
            element?.close();
            requestAnimationFrame(() => {
                if (document.querySelector('dialog[open]')) return;
                const target =
                    opener instanceof HTMLElement &&
                    opener.isConnected &&
                    !opener.matches(':disabled')
                        ? opener
                        : fallbackFocus?.current;
                target?.focus({ preventScroll: true });
            });
        };
    }, [fallbackFocus, initialFocus]);
    return (
        <dialog
            ref={ref}
            className={styles.dialog}
            aria-labelledby="modal-title"
            onCancel={(event) => {
                event.preventDefault();
                if (!busy) close();
            }}
        >
            <header>
                <h2 id="modal-title">{title}</h2>
                <button
                    type="button"
                    className="button secondary icon"
                    disabled={busy}
                    onClick={close}
                    aria-label="Закрыть окно"
                >
                    <X size={18} />
                </button>
            </header>
            {children}
        </dialog>
    );
}
