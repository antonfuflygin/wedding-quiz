import { io, type Socket } from 'socket.io-client';
import { getSocketUrl } from '@/shared/api';

export function createSocket(url?: string): Socket {
  return io(url ?? getSocketUrl(), { transports: ['websocket', 'polling'] });
}
