import type { ProjectStatus } from '../../../../shared/contracts';
import type { TaskStatus } from '../../../../shared/taskRules';

export const projectStatusLabels: Record<ProjectStatus, string> = {
    planned: 'Запланирован',
    active: 'В работе',
    completed: 'Завершён',
};
export const taskStatusLabels: Record<TaskStatus, string> = {
    todo: 'К выполнению',
    in_progress: 'В работе',
    done: 'Готово',
};

export function dateLabel(value: string | null | undefined) {
    return value?.split('-').reverse().join('.') ?? '';
}
