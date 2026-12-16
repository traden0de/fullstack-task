export class StaleTaskError extends Error {
    constructor() {
        super('Задача изменена, перенесена или удалена. Закройте окно, чтобы обновить список.');
    }
}

export function errorMessage(error: unknown) {
    return error instanceof TypeError
        ? 'Нет связи с сервером. Проверьте подключение и повторите попытку.'
        : error instanceof Error
          ? error.message
          : 'Не удалось выполнить операцию.';
}
