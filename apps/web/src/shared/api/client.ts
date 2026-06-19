import type {
  Answer,
  CreateSessionResponse,
  Question,
  Round,
  RoundWithQuestions,
  SessionDetailResponse,
} from '@wedding-quiz/shared';
import { getAdminToken } from '../lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || 'Request failed');
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  login: (code: string) =>
    request<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  verifyAdmin: () => request<{ ok: true }>('/api/admin/me'),

  createSession: () => request<CreateSessionResponse>('/api/sessions', { method: 'POST' }),

  getSession: (slug: string) => request<SessionDetailResponse>(`/api/sessions/${slug}`),

  getRounds: () => request<RoundWithQuestions[]>('/api/rounds'),

  addRound: (data: { title: string }) =>
    request<Round>('/api/rounds', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateRound: (id: string, data: { title?: string }) =>
    request<Round>(`/api/rounds/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteRound: (id: string) =>
    request<{ ok: true }>(`/api/rounds/${id}`, { method: 'DELETE' }),

  getQuestions: () => request<Question[]>('/api/questions'),

  addQuestion: (data: { roundId: string; text: string; durationSeconds?: number }) =>
    request<Question>('/api/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateQuestion: (id: string, data: { text?: string; durationSeconds?: number }) =>
    request<Question>(`/api/questions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteQuestion: (id: string) =>
    request<{ ok: true }>(`/api/questions/${id}`, { method: 'DELETE' }),

  startQuiz: (slug: string) =>
    request(`/api/sessions/${slug}/start`, { method: 'POST' }),

  endQuiz: (slug: string) =>
    request(`/api/sessions/${slug}/end`, { method: 'POST' }),

  startRound: (slug: string, roundId: string) =>
    request<{ round: Round }>(`/api/sessions/${slug}/rounds/${roundId}/start`, {
      method: 'POST',
    }),

  endRound: (slug: string) =>
    request<{ roundId: string }>(`/api/sessions/${slug}/rounds/end`, { method: 'POST' }),

  startQuestion: (slug: string, questionId: string) =>
    request<{ question: Question; endsAt: string; durationSeconds: number }>(
      `/api/sessions/${slug}/questions/${questionId}/start`,
      { method: 'POST' },
    ),

  endQuestion: (slug: string) =>
    request(`/api/sessions/${slug}/questions/end`, { method: 'POST' }),

  getPlayers: (slug: string) =>
    request<import('@wedding-quiz/shared').Player[]>(`/api/sessions/${slug}/players`),

  getAnswers: (slug: string, questionId?: string) => {
    const q = questionId ? `?questionId=${questionId}` : '';
    return request<Answer[]>(`/api/sessions/${slug}/answers${q}`);
  },

  getQuizSummary: (slug: string) =>
    request<import('@wedding-quiz/shared').QuizEndedPayload['summary']>(
      `/api/sessions/${slug}/summary`,
    ),

  cleanupPastSessions: (slug: string) =>
    request<{ deletedSessions: number }>(`/api/sessions/${slug}/cleanup`, {
      method: 'POST',
    }),
};

export function getSocketUrl() {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
}
