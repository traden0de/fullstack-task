import { Router } from 'express';
import { projectsController } from '../controllers/projects.js';
import type { Database } from '../database.js';
import { projectsModel } from '../models/projects.js';

export function projectsRoutes(db: Database) {
    const router = Router();
    const controller = projectsController(projectsModel(db));
    router.get('/', controller.list);
    router.post('/', controller.create);
    router.get('/:id', controller.get);
    router.put('/:id', controller.update);
    router.delete('/:id', controller.remove);
    return router;
}
