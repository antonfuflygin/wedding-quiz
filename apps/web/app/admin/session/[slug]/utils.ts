export function normalizeSessionStatus(status: string): string {
  return status === 'FINISHED' ? 'WAITING' : status;
}

export function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Ошибка';
}
