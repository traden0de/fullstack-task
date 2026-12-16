import { z } from 'zod';
import { projectStatuses } from '../../shared/contracts.js';
import type { PageRequest, ProjectInput, TaskInput, TaskPageRequest } from '../../shared/contracts.js';
import { estimatePattern, taskStatuses } from '../../shared/taskRules.js';

const positiveInt = z.number().int().min(1).max(2147483647);
const priority = z.number().int().min(1).max(5);
const name = z
    .string()
    .trim()
    .min(1)
    .max(120)
    .refine((value) => !value.includes('\0'));
const date = z.iso.date().refine((value) => !value.startsWith('0000-'));
const queryInt = z
    .string()
    .regex(/^\d{1,10}$/)
    .transform(Number);

export const idSchema = queryInt.pipe(positiveInt);
export const resourceParams = z.object({ id: idSchema });
export const pageSchema = z.object({
    limit: queryInt.pipe(z.number().int().min(1).max(100)).optional().default(30),
    offset: queryInt.pipe(z.number().int().min(0).max(2147483647)).optional().default(0),
}) satisfies z.ZodType<PageRequest>;
export const taskPageSchema = pageSchema.extend({ projectId: idSchema.optional() }) satisfies z.ZodType<TaskPageRequest>;

export const projectSchema = z.strictObject({
    name,
    status: z.enum(projectStatuses),
    budget: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/),
    startsOn: date,
    priority,
}) satisfies z.ZodType<ProjectInput>;

export const taskSchema = z.strictObject({
    projectId: positiveInt,
    title: name,
    status: z.enum(taskStatuses),
    estimateHours: z.string().regex(estimatePattern),
    dueOn: date,
    priority,
}) satisfies z.ZodType<TaskInput>;
