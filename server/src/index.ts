import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createApp } from './app.js';
import { connect } from './database.js';

const config = z
    .object({
        DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
        HOST: z.string().min(1).default('127.0.0.1'),
        PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    })
    .safeParse(process.env);

async function start() {
    if (!config.success) {
        console.error('Проверьте DATABASE_URL, HOST и PORT в окружении сервера.');
        process.exitCode = 1;
        return;
    }
    const { DATABASE_URL, HOST, PORT } = config.data;
    const db = connect(DATABASE_URL);
    try {
        await db.none('SELECT id FROM projects LIMIT 0');
        await db.none('SELECT id, version FROM tasks LIMIT 0');
    } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === '42703') {
            console.error(
                'Схема базы устарела. Примените migrations/001-task-version.sql к базе project_desk.',
            );
        } else {
            console.error(
                'Не удалось подключиться к PostgreSQL или найти таблицы. Проверьте конфигурацию и выполните init-db.sql.',
            );
        }
        await db.$pool.end();
        process.exitCode = 1;
        return;
    }
    // Vite serves the client in development. Only the compiled entry serves static files.
    const clientDirectory = import.meta.url.endsWith('.js')
        ? fileURLToPath(new URL('../../../../client/dist/', import.meta.url))
        : undefined;
    const server = createApp(db, clientDirectory).listen(PORT, HOST, () => {
        console.info('Сервер слушает ' + HOST + ':' + PORT);
    });
    server.once('error', () => {
        console.error('Не удалось открыть HTTP-порт. Проверьте HOST и PORT.');
        process.exitCode = 1;
        void db.$pool.end();
    });
    function shutdown() {
        server.close(() => {
            void db.$pool.end();
        });
    }
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}

await start();
