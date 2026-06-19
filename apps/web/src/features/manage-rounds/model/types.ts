import type { Question, Round } from '@wedding-quiz/shared';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';

export type ManageRoundsSync = {
  currentRound: Round | null;
  currentQuestion: Question | null;
  setCurrentRound: Dispatch<SetStateAction<Round | null>>;
  setCurrentQuestion: Dispatch<SetStateAction<Question | null>>;
};

export type ManageRoundsSyncRef = MutableRefObject<ManageRoundsSync>;
