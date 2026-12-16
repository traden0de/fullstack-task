import type { TaskSnapshot, TaskStatus } from './taskRules.js';

export const projectStatuses = ['planned', 'active', 'completed'] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export interface ProjectInput {
    name: string;
    status: ProjectStatus;
    budget: string;
    startsOn: string;
    priority: number;
}

export type Project = ProjectInput & { id: number };

export interface TaskInput {
    projectId: number;
    title: string;
    status: TaskStatus;
    estimateHours: string;
    dueOn: string;
    priority: number;
}

export type Task = TaskInput & TaskSnapshot;

export interface Page<T> {
    items: T[];
    total: number;
}

export interface PageRequest {
    limit: number;
    offset: number;
}

export type TaskPageRequest = PageRequest & { projectId?: number };
