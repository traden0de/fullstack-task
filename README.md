# Проектный офис

Реестр проектов и связанных задач на React, AG Grid, Node.js и PostgreSQL.

## Запуск

Нужны Node.js 22.13+ (ветка 22) или 24+, npm, запущенный PostgreSQL 14+ и `psql` в PATH. Для создания базы нужна роль с правом `CREATEDB`.

1. Из корня проекта установите зависимости и создайте демобазу.

   ```bash
   npm ci
   psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -f init-db.sql
   ```

2. Скопируйте `server/.env.example` в `server/.env` и укажите строку подключения к `project_desk` в `DATABASE_URL`.
3. Выполните `npm run dev` и откройте [127.0.0.1:5173](http://127.0.0.1:5173). API по умолчанию работает на порту 3000. Если PostgreSQL слушает на другом порту, замените 5432 в командах psql и в DATABASE_URL.

Если вы обновляете старую базу без поля `version` в таблице `tasks`, вместо инициализации выполните миграцию.

```bash
psql -h 127.0.0.1 -p 5432 -U postgres -d project_desk -f migrations/001-task-version.sql
```

Для production-запуска остановите режим разработки, выполните `npm run build`, затем `npm start`. Express раздаёт приложение на [127.0.0.1:3000](http://127.0.0.1:3000).
