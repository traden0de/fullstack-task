import { useState } from 'react';
import { DialogShell } from '../../../components/DialogShell';
import { useTaskError } from '../useTaskError';
import type { Actions } from '../useTaskError';
import type { FormEvent } from 'react';
import { estimatePattern, taskStatuses as statuses } from '../../../../../shared/taskRules';
import { saveTask } from '../../../api';
import type { Project, Task } from '../../../../../shared/contracts';
import type { TaskStatus } from '../../../../../shared/taskRules';
import { dateLabel, taskStatusLabels } from '../presentation';
import dialogStyles from '../TaskDialogLayout.module.css';
import styles from './TaskDialog.module.css';

export function TaskDialog({
    project,
    task,
    onSaved,
    fallbackFocus,
    ...actions
}: Actions & { project: Project; task?: Task; onSaved: () => void }) {
    const [title, setTitle] = useState(task?.title ?? '');
    const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo');
    const [estimateHours, setEstimateHours] = useState(task?.estimateHours ?? '');
    const [dueOn, setDueOn] = useState(task?.dueOn ?? '');
    const [priority, setPriority] = useState(task?.priority ?? 3);
    const { stale, error, setError, fail, dismiss } = useTaskError(actions);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy || stale) return;

        const name = title.trim();
        const estimate = estimateHours.trim().replace(',', '.');
        if (!name) {
            setError('Введите название задачи.');
            document.getElementById('task-title-input')?.focus();
            return;
        }
        if (!estimatePattern.test(estimate)) {
            setError('Укажите оценку от 0 до 999999,99 часа, не более двух знаков после запятой.');
            document.getElementById('task-estimate-input')?.focus();
            return;
        }
        setBusy(true);
        setError('');
        try {
            await saveTask(
                {
                    projectId: project.id,
                    title: name,
                    status,
                    estimateHours: estimate,
                    dueOn,
                    priority,
                },
                task,
            );
            onSaved();
        } catch (reason) {
            fail(reason);
        } finally {
            setBusy(false);
        }
    }

    return (
        <DialogShell
            fallbackFocus={fallbackFocus}
            initialFocus="#task-title-input"
            title={task ? 'Изменить задачу' : 'Добавить задачу'}
            close={dismiss}
            busy={busy}
        >
            <form className={dialogStyles.body} onSubmit={submit}>
                <fieldset className={styles.fields} disabled={busy || stale}>
                    <div className={styles.full}>
                        <label htmlFor="task-project">Проект</label>
                        <input id="task-project" value={project.name} readOnly />
                    </div>
                    <div className={styles.full}>
                        <label htmlFor="task-title-input">Название задачи</label>
                        <input
                            id="task-title-input"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            required
                            maxLength={120}
                        />
                    </div>
                    <div>
                        <label htmlFor="task-status">Статус</label>
                        <select
                            id="task-status"
                            value={status}
                            onChange={(event) => {
                                const value = statuses.find((item) => item === event.target.value);
                                if (value) setStatus(value);
                            }}
                        >
                            {statuses.map((key) => (
                                <option key={key} value={key}>
                                    {taskStatusLabels[key]}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="task-estimate-input">Оценка, ч</label>
                        <input
                            id="task-estimate-input"
                            inputMode="decimal"
                            value={estimateHours}
                            onChange={(event) => setEstimateHours(event.target.value)}
                            placeholder="Например, 4,5"
                            maxLength={9}
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="task-due">Срок</label>
                        <input
                            id="task-due"
                            type="date"
                            min="0001-01-01"
                            max="9999-12-31"
                            required
                            value={dueOn}
                            onChange={(event) => setDueOn(event.target.value)}
                            aria-describedby="task-date-label"
                        />
                        <small id="task-date-label">{dueOn && dateLabel(dueOn)}</small>
                    </div>
                    <div>
                        <label htmlFor="task-priority">Приоритет</label>
                        <select
                            id="task-priority"
                            value={priority}
                            onChange={(event) => setPriority(Number(event.target.value))}
                        >
                            {[1, 2, 3, 4, 5].map((value) => (
                                <option key={value} value={value}>
                                    {value}
                                </option>
                            ))}
                        </select>
                    </div>
                </fieldset>
                {error && (
                    <p className={dialogStyles.error} role="alert">
                        {error}
                    </p>
                )}
                <div className={dialogStyles.actions}>
                    <button
                        type="button"
                        className="button secondary"
                        onClick={dismiss}
                        disabled={busy}
                    >
                        {stale ? 'Обновить список' : 'Отмена'}
                    </button>
                    <button type="submit" className="button primary" disabled={busy || stale}>
                        {busy ? 'Сохранение…' : 'Сохранить'}
                    </button>
                </div>
            </form>
        </DialogShell>
    );
}
