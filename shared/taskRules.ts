export const taskStatuses = ['todo', 'in_progress', 'done'] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export const estimatePattern = /^\d{1,6}(\.\d{1,2})?$/;

export interface TaskSnapshot {
    id: number;
    projectId: number;
    version: number;
}

export function taskTag({ id, projectId, version }: TaskSnapshot) {
    return '"task-' + id + '-' + projectId + '-' + version + '"';
}
