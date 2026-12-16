import { useCallback, useRef, useState } from 'react';
import { ListChecks, Pencil, Plus, RotateCw, Trash2 } from 'lucide-react';
import { fetchTasks } from '../../../api';
import type { Project, Task } from '../../../../../shared/contracts';
import { AsyncGrid } from '../../../components/AsyncGrid';
import { compactTasks, taskColumns } from '../columns';
import { DeleteTaskDialog } from '../DeleteTaskDialog';
import { TaskDialog } from '../TaskDialog';
import panelStyles from '../ProjectPanel.module.css';
import taskStyles from './ProjectTasks.module.css';

const numberFormat = new Intl.NumberFormat('ru-RU');

type Dialog = { kind: 'create' } | { kind: 'edit' | 'delete'; task: Task };

export function ProjectTasks({ project, compact }: { project?: Project; compact: boolean }) {
    const addTaskButton = useRef<HTMLButtonElement>(null);
    const [selected, setSelected] = useState<Task>();
    const [total, setTotal] = useState<number>();
    const [revision, setRevision] = useState(0);
    const [dialog, setDialog] = useState<Dialog>();
    const [notice, setNotice] = useState('');
    const projectId = project?.id;
    const load = useCallback(
        (limit: number, offset: number, signal: AbortSignal) => {
            if (projectId === undefined) return Promise.resolve({ items: [], total: 0 });
            return fetchTasks(projectId, limit, offset, signal);
        },
        [projectId],
    );

    function refresh(message = '') {
        setDialog(undefined);
        setSelected(undefined);
        setTotal(undefined);
        setRevision((value) => value + 1);
        setNotice(message);
    }

    return (
        <section className={panelStyles.card} aria-labelledby="tasks-title">
            <header>
                <span className={panelStyles.sectionIcon}>
                    <ListChecks size={20} />
                </span>
                <div>
                    <h2 id="tasks-title">Задачи</h2>
                    <p>{project ? project.name : 'Проект не выбран'}</p>
                </div>
                {total !== undefined && (
                    <span className={panelStyles.count}>Всего {numberFormat.format(total)}</span>
                )}
            </header>
            <div className={taskStyles.toolbar}>
                <button
                    ref={addTaskButton}
                    type="button"
                    className="button primary"
                    disabled={!project}
                    onClick={() => setDialog({ kind: 'create' })}
                >
                    <Plus size={17} />
                    Добавить запись
                </button>
                <button
                    type="button"
                    className="button secondary"
                    disabled={!selected}
                    onClick={() => {
                        if (selected) setDialog({ kind: 'edit', task: selected });
                    }}
                >
                    <Pencil size={15} />
                    Изменить
                </button>
                <button
                    type="button"
                    className="button destructive"
                    disabled={!selected}
                    onClick={() => {
                        if (selected) setDialog({ kind: 'delete', task: selected });
                    }}
                >
                    <Trash2 size={16} />
                    Удалить
                </button>
                {project && (
                    <button
                        className={'button secondary ' + taskStyles.refresh}
                        aria-label="Обновить задачи"
                        title="Обновить задачи"
                        onClick={() => refresh()}
                    >
                        <RotateCw size={16} />
                    </button>
                )}
            </div>
            {selected && (
                <p className={taskStyles.selected} aria-live="polite">
                    Задача № {selected.id} · {selected.title}
                </p>
            )}
            {notice && (
                <p className={taskStyles.notice} role="status">
                    {notice}
                </p>
            )}
            <div className={taskStyles.tasksGrid}>
                <AsyncGrid
                    key={revision}
                    compact={compact}
                    columns={compact ? compactTasks : taskColumns}
                    load={load}
                    onSelect={setSelected}
                    onTotal={setTotal}
                    label="Таблица задач"
                    empty={
                        project ? 'У проекта пока нет задач.' : 'Выберите проект в таблице выше.'
                    }
                />
            </div>
            {project &&
                dialog &&
                (dialog.kind === 'delete' ? (
                    <DeleteTaskDialog
                        task={dialog.task}
                        close={() => setDialog(undefined)}
                        fallbackFocus={addTaskButton}
                        onConflict={() => refresh()}
                        onDeleted={() => refresh('Задача удалена.')}
                    />
                ) : (
                    <TaskDialog
                        project={project}
                        task={dialog.kind === 'edit' ? dialog.task : undefined}
                        close={() => setDialog(undefined)}
                        fallbackFocus={addTaskButton}
                        onConflict={() => refresh()}
                        onSaved={() =>
                            refresh(
                                dialog.kind === 'edit'
                                    ? 'Изменения сохранены.'
                                    : 'Задача добавлена.',
                            )
                        }
                    />
                ))}
        </section>
    );
}
