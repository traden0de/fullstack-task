import pgPromise from 'pg-promise';

const pgp = pgPromise({ pgFormatting: true });

export function connect(connectionString: string) {
    return pgp({ connectionString, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
}

export type Database = ReturnType<typeof connect>;
