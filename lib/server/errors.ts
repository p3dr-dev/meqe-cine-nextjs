export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class DatabaseNotConfiguredError extends AppError {
  constructor() {
    super('O banco de dados não está configurado.', 'DATABASE_NOT_CONFIGURED', 503);
    this.name = 'DatabaseNotConfiguredError';
  }
}
