import type { Database } from '../database.js';
import type { Page, PageRequest, Project, ProjectInput } from '../../../shared/contracts.js';

const fields =
    'id, name, status, budget::text, ' +
    'to_char(starts_on, \'YYYY-MM-DD\') AS "startsOn", priority';

export function projectsModel(db: Database) {
    return {
        list({ limit, offset }: PageRequest) {
            return db.one<Page<Project>>(
                'SELECT (SELECT count(*)::integer FROM projects) AS total, ' +
                    'coalesce((SELECT json_agg(page ORDER BY page.id) FROM (' +
                    'SELECT ' +
                    fields +
                    ' FROM projects ORDER BY id LIMIT $1 OFFSET $2' +
                    ") page), '[]'::json) AS items",
                [limit, offset],
            );
        },
        find(id: number) {
            return db.oneOrNone<Project>('SELECT ' + fields + ' FROM projects WHERE id = $1', [id]);
        },
        create({ name, status, budget, startsOn, priority }: ProjectInput) {
            return db.one<Project>(
                'INSERT INTO projects (name, status, budget, starts_on, priority) ' +
                    'VALUES ($1, $2, $3, $4, $5) RETURNING ' +
                    fields,
                [name, status, budget, startsOn, priority],
            );
        },
        update(id: number, { name, status, budget, startsOn, priority }: ProjectInput) {
            return db.oneOrNone<Project>(
                'UPDATE projects SET name = $2, status = $3, budget = $4, starts_on = $5, priority = $6 ' +
                    'WHERE id = $1 RETURNING ' +
                    fields,
                [id, name, status, budget, startsOn, priority],
            );
        },
        remove(id: number) {
            return db.result(
                'DELETE FROM projects WHERE id = $1',
                [id],
                (result) => result.rowCount !== 0,
            );
        },
    };
}
