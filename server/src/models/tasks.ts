import type { Database } from '../database.js';
import type { Page, TaskPageRequest, Task, TaskInput } from '../../../shared/contracts.js';

type TaskVersion = Pick<Task, 'projectId' | 'version'>;
const fields =
    'id, version, project_id AS "projectId", title, status, estimate_hours::text AS "estimateHours", ' +
    'to_char(due_on, \'YYYY-MM-DD\') AS "dueOn", priority';
const projectFilter = ' WHERE ($3::integer IS NULL OR project_id = $3)';

export function tasksModel(db: Database) {
    return {
        list({ limit, offset, projectId }: TaskPageRequest) {
            return db.one<Page<Task>>(
                'SELECT (SELECT count(*)::integer FROM tasks' +
                    projectFilter +
                    ') AS total, ' +
                    'coalesce((SELECT json_agg(page ORDER BY page.id) FROM (' +
                    'SELECT ' +
                    fields +
                    ' FROM tasks' +
                    projectFilter +
                    ' ORDER BY id LIMIT $1 OFFSET $2' +
                    ") page), '[]'::json) AS items",
                [limit, offset, projectId ?? null],
            );
        },
        find(id: number) {
            return db.oneOrNone<Task>('SELECT ' + fields + ' FROM tasks WHERE id = $1', [id]);
        },
        create({ projectId, title, status, estimateHours, dueOn, priority }: TaskInput) {
            return db.one<Task>(
                'INSERT INTO tasks (project_id, title, status, estimate_hours, due_on, priority) ' +
                    'VALUES ($1, $2, $3, $4, $5, $6) RETURNING ' +
                    fields,
                [projectId, title, status, estimateHours, dueOn, priority],
            );
        },
        update(
            id: number,
            { projectId, title, status, estimateHours, dueOn, priority }: TaskInput,
            expected?: TaskVersion,
        ) {
            return db.oneOrNone<Task>(
                'UPDATE tasks SET version = version + 1, project_id = $2, title = $3, status = $4, ' +
                    'estimate_hours = $5, due_on = $6, priority = $7 ' +
                    'WHERE id = $1 AND ($8::int IS NULL OR (project_id = $8 AND version = $9)) RETURNING ' +
                    fields,
                [
                    id,
                    projectId,
                    title,
                    status,
                    estimateHours,
                    dueOn,
                    priority,
                    expected?.projectId ?? null,
                    expected?.version ?? null,
                ],
            );
        },
        remove(id: number, expected?: TaskVersion) {
            return db.result(
                'DELETE FROM tasks WHERE id = $1 AND ($2::int IS NULL OR (project_id = $2 AND version = $3))',
                [id, expected?.projectId ?? null, expected?.version ?? null],
                (result) => result.rowCount !== 0,
            );
        },
    };
}
