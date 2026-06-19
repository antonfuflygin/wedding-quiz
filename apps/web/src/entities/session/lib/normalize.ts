export function normalizeSessionStatus(status: string): string {
  return status === 'FINISHED' ? 'WAITING' : status;
}
