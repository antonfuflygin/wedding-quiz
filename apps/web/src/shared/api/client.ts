import type {
  Answer,
  CreateSessionResponse,
  Question,
  Round,
  RoundSummary,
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

  setActivePosition: (slug: string, roundId: string, questionId?: string) =>
    request<{ activeRound: Round; activeQuestion: Question }>(`/api/sessions/${slug}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ roundId, questionId }),
    }),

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

  addQuestion: (data: {
    roundId: string;
    text: string;
    durationSeconds?: number;
    type?: import('@wedding-quiz/shared').QuestionType;
    imageUrl?: string | null;
    hideTextFromPlayers?: boolean;
    options?: { text: string }[];
  }) =>
    request<Question>('/api/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateQuestion: (
    id: string,
    data: {
      text?: string;
      durationSeconds?: number;
      type?: import('@wedding-quiz/shared').QuestionType;
      imageUrl?: string | null;
      hideTextFromPlayers?: boolean;
      options?: { text: string }[];
    },
  ) =>
    request<Question>(`/api/questions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteQuestion: (id: string) =>
    request<{ ok: true }>(`/api/questions/${id}`, { method: 'DELETE' }),

  startQuiz: (slug: string) =>
    request<
      SessionDetailResponse & {
        round: Round | null;
        question: Question | null;
        endsAt: string | null;
        durationSeconds: number | null;
        autoAdvance: boolean;
      }
    >(`/api/sessions/${slug}/start`, { method: 'POST' }),

  endQuiz: (slug: string) =>
    request(`/api/sessions/${slug}/end`, { method: 'POST' }),

  startRound: (slug: string, roundId: string) =>
    request<{
      round: Round;
      question: Question;
      endsAt: string;
      durationSeconds: number;
      autoAdvance: boolean;
    }>(`/api/sessions/${slug}/rounds/${roundId}/start`, { method: 'POST' }),

  endRound: (slug: string) =>
    request<{
      roundId: string;
      activeRound: Round | null;
      activeQuestion: Question | null;
    }>(`/api/sessions/${slug}/rounds/end`, { method: 'POST' }),

  startQuestion: (slug: string, questionId: string) =>
    request<{
      round: Round;
      question: Question;
      endsAt: string;
      durationSeconds: number;
      roundStarted: boolean;
    }>(`/api/sessions/${slug}/questions/${questionId}/start`, { method: 'POST' }),

  endQuestion: (slug: string) =>
    request<{
      questionId: string;
      activeQuestion: Question | null;
      nextQuestionStart?: { question: Question; endsAt: string; durationSeconds: number };
      roundEnded?: {
        roundId: string;
        activeRound: Round | null;
        activeQuestion: Question | null;
      };
    }>(`/api/sessions/${slug}/questions/end`, { method: 'POST' }),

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

  getRoundSummary: (slug: string, roundId: string) =>
    request<RoundSummary>(`/api/sessions/${slug}/rounds/${roundId}/summary`),

  setAnswerScore: (slug: string, answerId: string, score: number | null) =>
    request<Answer>(`/api/sessions/${slug}/answers/${answerId}/score`, {
      method: 'PATCH',
      body: JSON.stringify({ score }),
    }),

  cleanupPastSessions: (slug: string) =>
    request<{ deletedSessions: number }>(`/api/sessions/${slug}/cleanup`, {
      method: 'POST',
    }),

  uploadImage: async (file: File): Promise<{ url: string }> => {
    const token = getAdminToken();
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_URL}/api/uploads`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'Upload failed');
    }
    return res.json();
  },
};

export function getSocketUrl() {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
}
