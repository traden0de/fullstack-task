import { useState } from 'react';
import { DialogShell } from '../../../components/DialogShell';
import { useTaskError } from '../useTaskError';
import type { Actions } from '../useTaskError';
import { removeTask } from '../../../api';
import type { Task } from '../../../../../shared/contracts';
import styles from '../TaskDialogLayout.module.css';

export function DeleteTaskDialog({
    task,
    onDeleted,
    fallbackFocus,
    ...actions
}: Actions & { task: Task; onDeleted: () => void }) {
    const [busy, setBusy] = useState(false);
    const { stale, error, setError, fail, dismiss } = useTaskError(actions);
    async function confirm() {
        if (busy || stale) return;
        setBusy(true);
        setError('');
        try {
            await removeTask(task);
            onDeleted();
        } catch (reason) {
            fail(reason);
        } finally {
            setBusy(false);
        }
    }
    return (
        <DialogShell
            title="Удалить задачу?"
            busy={busy}
            close={dismiss}
            fallbackFocus={fallbackFocus}
        >
            <div className={styles.body}>
                <p>Задача «{task.title}» будет удалена из проекта.</p>
                {error && (
                    <p className={styles.error} role="alert">
                        {error}
                    </p>
                )}
                <div className={styles.actions}>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={dismiss}
                        disabled={busy}
                    >
                        {stale ? 'Обновить список' : 'Отмена'}
                    </button>
                    <button
                        type="button"
                        className="button danger"
                        onClick={() => void confirm()}
                        disabled={busy || stale}
                    >
                        {busy ? 'Удаление…' : 'Удалить'}
                    </button>
                </div>
            </div>
        </DialogShell>
    );
}
