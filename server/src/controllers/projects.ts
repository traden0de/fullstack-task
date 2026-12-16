import type { Request, Response } from 'express';
import { HttpError } from '../errors.js';
import type { projectsModel } from '../models/projects.js';
import { resourceParams, pageSchema, projectSchema } from '../validation.js';

export function projectsController(model: ReturnType<typeof projectsModel>) {
    const notFound = () => new HttpError(404, 'Проект не найден.');
    return {
        async list(request: Request, response: Response) {
            response.json(await model.list(pageSchema.parse(request.query)));
        },
        async get(request: Request, response: Response) {
            const row = await model.find(resourceParams.parse(request.params).id);
            if (!row) throw notFound();
            response.json(row);
        },
        async create(request: Request, response: Response) {
            const row = await model.create(projectSchema.parse(request.body));
            response
                .status(201)
                .location('/api/projects/' + row.id)
                .json(row);
        },
        async update(request: Request, response: Response) {
            const id = resourceParams.parse(request.params).id;
            const row = await model.update(id, projectSchema.parse(request.body));
            if (!row) throw notFound();
            response.json(row);
        },
        async remove(request: Request, response: Response) {
            if (!(await model.remove(resourceParams.parse(request.params).id))) throw notFound();
            response.sendStatus(204);
        },
    };
}
