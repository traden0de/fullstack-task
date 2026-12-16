import { once } from 'node:events';
import express from 'express';
import { errorHandler } from '../src/errors.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { idSchema, pageSchema, projectSchema, taskSchema } from '../src/validation.js';

const project = {
    name: ' Программа ',
    status: 'active',
    budget: '450000.20',
    startsOn: '2024-02-29',
    priority: 1,
};
const task = {
    projectId: 1,
    title: 'Проверка',
    status: 'todo',
    estimateHours: '2.25',
    dueOn: '2026-03-01',
    priority: 3,
};

test('параметры страниц и идентификаторы ограничены целыми значениями', () => {
    assert.deepEqual(pageSchema.parse({}), { limit: 30, offset: 0 });
    assert.deepEqual(pageSchema.parse({ limit: '100', offset: '20' }), { limit: 100, offset: 20 });
    for (const limit of ['0', '101', '1e2', '1.2', ['1', '2']])
        assert.equal(pageSchema.safeParse({ limit }).success, false);
    assert.equal(idSchema.safeParse('2147483648').success, false);
    assert.equal(idSchema.safeParse('0').success, false);
});

test('принимает точные десятичные значения и корректную календарную дату', () => {
    assert.deepEqual(projectSchema.parse(project), { ...project, name: 'Программа' });
    assert.deepEqual(taskSchema.parse(task), task);
    for (const estimateHours of ['-2', '1.234', '1000000', 2.25]) {
        assert.equal(taskSchema.safeParse({ ...task, estimateHours }).success, false);
    }
    assert.equal(taskSchema.safeParse({ ...task, dueOn: '2026-02-29' }).success, false);
    assert.equal(taskSchema.safeParse({ ...task, dueOn: '0000-02-29' }).success, false);
    assert.equal(taskSchema.safeParse({ ...task, projectId: 0 }).success, false);
    assert.equal(taskSchema.safeParse({ ...task, unexpected: 'field' }).success, false);
});

test('код сбоя и шаблон маршрута попадают в журнал без пользовательских данных', async (t) => {
    const logger = t.mock.method(console, 'error', () => undefined);
    const app = express();
    const router = express.Router();
    router.get('/:id', () => {
        throw Object.assign(new Error('private-detail'), { code: 'ETIMEDOUT' });
    });
    app.use('/api/tasks', router);
    app.use(errorHandler);
    const server = app.listen(0, '127.0.0.1');
    try {
        await once(server, 'listening');
        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const response = await fetch(
            'http://127.0.0.1:' + address.port + '/api/tasks/12345?secret=private-detail',
        );
        assert.equal(response.status, 500);
        const requestId = response.headers.get('x-request-id');
        assert.ok(requestId);
        assert.deepEqual(logger.mock.calls[0]?.arguments, [
            'HTTP 500',
            { requestId, method: 'GET', route: '/api/tasks/:id', code: 'ETIMEDOUT' },
        ]);
        assert.doesNotMatch(await response.text(), /private-detail|ETIMEDOUT/);
    } finally {
        server.close();
    }
});
