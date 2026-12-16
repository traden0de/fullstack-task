import { taskTag } from '../../shared/taskRules';
import type { Page, Project, Task, TaskInput } from '../../shared/contracts';
import { StaleTaskError } from './apiErrors';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch('/api' + url, init);
    if (response.status === 412 || (response.status === 404 && init?.method === 'PUT'))
        throw new StaleTaskError();
    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        const message =
            typeof body === 'object' &&
            body !== null &&
            'message' in body &&
            typeof body.message === 'string'
                ? body.message
                : 'Сервер не смог обработать запрос.';
        throw new Error(message);
    }
    return response.json();
}

function paging(limit: number, offset: number) {
    return new URLSearchParams({ limit: String(limit), offset: String(offset) });
}

export function fetchProjects(limit: number, offset: number, signal: AbortSignal) {
    return api<Page<Project>>('/projects?' + paging(limit, offset), { signal });
}

export function fetchTasks(projectId: number, limit: number, offset: number, signal: AbortSignal) {
    const params = paging(limit, offset);
    params.set('projectId', String(projectId));
    return api<Page<Task>>('/tasks?' + params, { signal });
}

export function saveTask(values: TaskInput, snapshot?: Task) {
    const id = snapshot?.id;
    return api<Task>('/tasks' + (id === undefined ? '' : '/' + id), {
        method: id === undefined ? 'POST' : 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...(snapshot && { 'If-Match': taskTag(snapshot) }),
        },
        body: JSON.stringify(values),
    });
}

export async function removeTask(task: Task) {
    const response = await fetch('/api/tasks/' + task.id, {
        method: 'DELETE',
        headers: { 'If-Match': taskTag(task) },
    });
    if (response.status === 404 || response.status === 412) throw new StaleTaskError();
    if (!response.ok) throw new Error('Не удалось удалить задачу.');
}
