export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
    /** Detalhes opcionais e nao sensiveis (ex.: codigos de assento do P1-8); omitidos quando ausentes. */
    public readonly details?: unknown,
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

/** Payload unico do erro de API: quem le so error/message segue intacto; details so aparece quando existe (P1-8 B1). */
export function buildErrorPayload(error: AppError): { error: string; message: string; details?: unknown } {
  return error.details === undefined
    ? { error: error.code, message: error.message }
    : { error: error.code, message: error.message, details: error.details };
}
