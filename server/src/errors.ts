import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
    if (response.headersSent) {
        next(error);
        return;
    }
    if (error instanceof HttpError) {
        response.status(error.status).json({ message: error.message });
        return;
    }
    if (error instanceof ZodError) {
        response.status(400).json({
            message: 'Проверьте параметры запроса.',
            fields: [...new Set(error.issues.map((issue) => issue.path.join('.') || 'body'))],
        });
        return;
    }
    if (typeof error === 'object' && error !== null) {
        if ('type' in error && error.type === 'entity.parse.failed') {
            response.status(400).json({ message: 'Тело запроса должно быть корректным JSON.' });
            return;
        }
        if ('type' in error && error.type === 'entity.too.large') {
            response.status(413).json({ message: 'Тело запроса слишком большое.' });
            return;
        }
        if ('status' in error && error.status === 415) {
            response.status(415).json({ message: 'Формат тела запроса не поддерживается.' });
            return;
        }
        if ('code' in error && (error.code === '23503' || error.code === '23001')) {
            response.status(409).json({
                message:
                    request.method === 'DELETE'
                        ? 'У проекта есть связанные задачи.'
                        : 'Указанный проект не существует.',
            });
            return;
        }
        if (
            'code' in error &&
            (error.code === '22003' || error.code === '22008' || error.code === '23514')
        ) {
            response
                .status(400)
                .json({ message: 'Введённые значения выходят за допустимые пределы.' });
            return;
        }
    }
    const requestId = randomUUID();
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    const resource = /^\/api\/(tasks|projects)(?=\/|$)/.exec(request.originalUrl)?.[0] ?? '/api';
    const route = request.route?.path;
    console.error('HTTP 500', {
        requestId,
        method: request.method,
        route: resource + (route === '/:id' ? '/:id' : ''),
        code: typeof code === 'string' && /^[A-Z0-9_]{3,30}$/.test(code) ? code : 'UNKNOWN',
    });
    response.set('X-Request-Id', requestId);
    response.status(500).json({ message: 'Не удалось обработать запрос. Повторите попытку.' });
};
