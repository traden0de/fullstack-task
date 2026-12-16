\set ON_ERROR_STOP on
SELECT 'CREATE DATABASE project_desk'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'project_desk')
\gexec
\connect project_desk
\encoding UTF8

BEGIN;

CREATE TABLE projects (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name            VARCHAR(120) NOT NULL CHECK (btrim(name) <> ''),
    status          VARCHAR(20) NOT NULL CHECK (status IN ('planned', 'active', 'completed')),
    budget          NUMERIC(12, 2) NOT NULL CHECK (budget >= 0),
    starts_on       DATE NOT NULL,
    priority        INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 5)
);

CREATE TABLE tasks (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    version         INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    project_id      INTEGER NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
    title           VARCHAR(120) NOT NULL CHECK (btrim(title) <> ''),
    status          VARCHAR(20) NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')),
    estimate_hours  NUMERIC(8, 2) NOT NULL CHECK (estimate_hours >= 0),
    due_on          DATE NOT NULL,
    priority        INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 5)
);

CREATE INDEX tasks_project_id_id_idx ON tasks (project_id, id);

INSERT INTO projects (
    name,
    status,
    budget,
    starts_on,
    priority
)
SELECT
    (ARRAY['Аудит площадок', 'Развитие инфраструктуры', 'Пилот раздельного сбора',
           'Мониторинг объектов', 'Актуализация реестра', 'Анализ маршрутов',
           'Цифровизация отчётности', 'Контроль подрядчиков'])[(n - 1) % 8 + 1]
        || ' / ' || lpad(n::text, 3, '0'),
    (ARRAY['active', 'planned', 'completed'])[(n - 1) % 3 + 1],
    275000 + n * 17350.25,
    DATE '2026-01-12' + (n - 1) * 2,
    5 - (n - 1) % 5
FROM generate_series(1, 180) AS seed(n)
ORDER BY n;

INSERT INTO tasks (
    project_id,
    title,
    status,
    estimate_hours,
    due_on,
    priority
)
SELECT
    projects.id,
    (ARRAY['Согласовать план работ', 'Подготовить исходные материалы',
           'Провести рабочую встречу', 'Проверить результаты'])[(n - 1) % 4 + 1],
    (ARRAY['in_progress', 'done', 'todo'])[(n - 1 + projects.id) % 3 + 1],
    3.50 + n * 2,
    projects.starts_on + n * 7,
    5 - (n - 1) % 5
FROM projects
CROSS JOIN LATERAL generate_series(1, 2 + projects.id % 3) AS seed(n)
WHERE projects.id % 9 <> 0
ORDER BY projects.id, n;

COMMIT;
