const STORAGE_KEY = 'wedding-quiz-player';

export function getStoredPlayer(slug: string): { playerId: string; username: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${slug}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function storePlayer(slug: string, playerId: string, username: string) {
  localStorage.setItem(`${STORAGE_KEY}:${slug}`, JSON.stringify({ playerId, username }));
}
