import { Router } from 'express';
import { tasksController } from '../controllers/tasks.js';
import type { Database } from '../database.js';
import { tasksModel } from '../models/tasks.js';

export function tasksRoutes(db: Database) {
    const router = Router();
    const controller = tasksController(tasksModel(db));
    router.get('/', controller.list);
    router.post('/', controller.create);
    router.get('/:id', controller.get);
    router.put('/:id', controller.update);
    router.delete('/:id', controller.remove);
    return router;
}
