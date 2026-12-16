import { taskTag } from '../../../shared/taskRules.js';
import type { Request, Response } from 'express';
import { HttpError } from '../errors.js';
import type { tasksModel } from '../models/tasks.js';
import { idSchema, resourceParams, taskPageSchema, taskSchema } from '../validation.js';

// Unconditional writes remain available to REST clients. The UI always sends a snapshot.
function precondition(request: Request, id: number) {
    const tag = request.get('If-Match');
    if (tag === undefined) return;
    const match = /^"task-(\d+)-(\d+)-(\d+)"$/.exec(tag);
    const project = idSchema.safeParse(match?.[2]);
    const version = idSchema.safeParse(match?.[3]);
    if (!project.success || !version.success || match?.[1] !== String(id)) {
        throw new HttpError(412, 'Версия задачи не соответствует запросу. Обновите список.');
    }
    return { projectId: project.data, version: version.data };
}

export function tasksController(model: ReturnType<typeof tasksModel>) {
    const notFound = () => new HttpError(404, 'Задача не найдена.');
    async function writeFailure(id: number, conditional: boolean) {
        if (conditional && (await model.find(id))) {
            return new HttpError(
                412,
                'Задача изменилась или перенесена. Закройте окно и проверьте обновлённый список.',
            );
        }
        return notFound();
    }
    return {
        async list(request: Request, response: Response) {
            response.json(await model.list(taskPageSchema.parse(request.query)));
        },
        async get(request: Request, response: Response) {
            const row = await model.find(resourceParams.parse(request.params).id);
            if (!row) throw notFound();
            response.set('ETag', taskTag(row)).json(row);
        },
        async create(request: Request, response: Response) {
            const row = await model.create(taskSchema.parse(request.body));
            response
                .status(201)
                .set('ETag', taskTag(row))
                .location('/api/tasks/' + row.id)
                .json(row);
        },
        async update(request: Request, response: Response) {
            const id = resourceParams.parse(request.params).id;
            const expected = precondition(request, id);
            const row = await model.update(id, taskSchema.parse(request.body), expected);
            if (!row) throw await writeFailure(id, !!expected);
            response.set('ETag', taskTag(row)).json(row);
        },
        async remove(request: Request, response: Response) {
            const { id } = resourceParams.parse(request.params);
            const expected = precondition(request, id);
            if (!(await model.remove(id, expected))) throw await writeFailure(id, !!expected);
            response.sendStatus(204);
        },
    };
}
