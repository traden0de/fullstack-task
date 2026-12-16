import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { connect } from '../src/database.js';

const dbUrl = process.env.TEST_DATABASE_URL;
if (!dbUrl)
    throw new Error('Для интеграционных тестов задайте TEST_DATABASE_URL для отдельной базы.');

test('REST и PostgreSQL: блоки, CRUD двух сущностей, валидация и внешний ключ', async () => {
    const db = connect(dbUrl);
    const server = createApp(db).listen(0, '127.0.0.1');
    let projectCreated: number | undefined;
    try {
        await once(server, 'listening');
        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const url = 'http://127.0.0.1:' + address.port + '/api';
        const get = (path: string) => fetch(url + path);
        const remove = (path: string) => fetch(url + path, { method: 'DELETE' });
        const send = (method: string, path: string, body: unknown) =>
            fetch(url + path, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

        for (const path of ['/tasks/0', '/projects/0']) {
            const bad = await get(path);
            assert.equal(bad.status, 400);
            assert.deepEqual((await bad.json()).fields, ['id']);
        }
        const pageOne = await get('/projects?limit=5&offset=0');
        assert.equal(pageOne.status, 200);
        const first = await pageOne.json();
        const second = await (await get('/projects?limit=5&offset=5')).json();
        assert.equal(first.items.length, 5);
        assert.equal(second.items.length, 5);
        assert.ok(first.items[4].id < second.items[0].id);
        assert.equal(first.total, second.total);
        assert.deepEqual(
            (await (await get('/projects?limit=10&offset=2147483647')).json()).items,
            [],
        );
        assert.equal((await get('/projects?limit=101')).status, 400);

        const data = {
            name: 'Проверка API',
            status: 'planned',
            budget: '1250.20',
            startsOn: '2026-01-21',
            priority: 5,
        };
        const made = await send('POST', '/projects', data);
        assert.equal(made.status, 201);
        const project = await made.json();
        projectCreated = project.id;
        assert.equal(project.budget, '1250.20');
        const projectPath = '/projects/' + project.id;
        assert.equal(made.headers.get('location'), '/api' + projectPath);
        assert.deepEqual(await (await get(projectPath)).json(), project);
        const changed = await send('PUT', projectPath, { ...data, status: 'active' });
        assert.equal(changed.status, 200);
        assert.equal((await changed.json()).status, 'active');

        const input = {
            projectId: project.id,
            title: "Задача ' на проверку",
            status: 'todo',
            estimateHours: '3.50',
            dueOn: '2026-02-01',
            priority: 1,
        };
        assert.equal(
            (await send('POST', '/tasks', { ...input, projectId: 2147483647 })).status,
            409,
        );
        assert.equal((await send('POST', '/tasks', { ...input, dueOn: '2026-02-30' })).status, 400);
        const added = await send('POST', '/tasks', input);
        assert.equal(added.status, 201);
        const task = await added.json();
        const taskPath = '/tasks/' + task.id;
        assert.deepEqual(await (await get(taskPath)).json(), task);
        assert.deepEqual(await (await get('/tasks?projectId=' + project.id)).json(), {
            items: [task],
            total: 1,
        });
        assert.equal((await remove(projectPath)).status, 409);
        const edited = await send('PUT', taskPath, { ...input, status: 'done' });
        assert.equal(edited.status, 200);
        assert.equal((await edited.json()).status, 'done');
        const previous = added.headers.get('etag');
        assert.ok(previous);
        assert.notEqual(edited.headers.get('etag'), previous);
        const stale = (method: string) =>
            fetch(url + taskPath, {
                method,
                headers: { 'If-Match': previous, 'Content-Type': 'application/json' },
                body: method === 'PUT' ? JSON.stringify(input) : undefined,
            });
        assert.equal((await stale('PUT')).status, 412);
        assert.equal((await stale('DELETE')).status, 412);
        const current = await get(taskPath);
        assert.equal((await current.json()).status, 'done');
        const tag = current.headers.get('etag');
        assert.ok(tag);
        const parallel = await Promise.all(
            ['A', 'B'].map((title) =>
                fetch(url + taskPath, {
                    method: 'PUT',
                    headers: { 'If-Match': tag, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...input, title }),
                }),
            ),
        );
        assert.deepEqual(parallel.map((r) => r.status).sort(), [200, 412]);
        assert.equal((await remove(taskPath)).status, 204);
        assert.equal((await get(taskPath)).status, 404);
        assert.equal((await remove(projectPath)).status, 204);
        projectCreated = undefined;
        assert.equal((await get(projectPath)).status, 404);
        assert.equal((await get('/unknown')).status, 404);
        const malformed = await fetch(url + '/projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{',
        });
        assert.equal(malformed.status, 400);
        assert.equal((await malformed.json()).message, 'Тело запроса должно быть корректным JSON.');
    } finally {
        try {
            if (projectCreated !== undefined) {
                await db.none('DELETE FROM tasks WHERE project_id = $1', [projectCreated]);
                await db.none('DELETE FROM projects WHERE id = $1', [projectCreated]);
            }
        } finally {
            server.close();
            await db.$pool.end();
        }
    }
});
