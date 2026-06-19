import { SessionStatus } from '@wedding-quiz/shared';

export enum EntitySessionStatus {
  WAITING = SessionStatus.WAITING,
  ACTIVE = SessionStatus.ACTIVE,
  FINISHED = SessionStatus.FINISHED,
}
