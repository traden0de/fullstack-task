import express from 'express';
import type { Database } from './database.js';
import { errorHandler, HttpError } from './errors.js';
import { projectsRoutes } from './routes/projects.js';
import { tasksRoutes } from './routes/tasks.js';

export function createApp(db: Database, clientDirectory?: string) {
    const app = express();
    app.disable('x-powered-by');
    app.use('/api', (request, response, next) => {
        response.set('Cache-Control', 'no-store');
        if (
            (request.method === 'POST' || request.method === 'PUT') &&
            !request.is('application/json')
        ) {
            throw new HttpError(415, 'Укажите Content-Type: application/json.');
        }
        next();
    });
    app.use('/api', express.json({ limit: '16kb' }));
    app.use('/api/projects', projectsRoutes(db));
    app.use('/api/tasks', tasksRoutes(db));
    app.use('/api', () => {
        throw new HttpError(404, 'Маршрут API не найден.');
    });
    if (clientDirectory) app.use(express.static(clientDirectory));
    app.use(() => {
        throw new HttpError(404, 'Страница не найдена.');
    });
    app.use(errorHandler);
    return app;
}
