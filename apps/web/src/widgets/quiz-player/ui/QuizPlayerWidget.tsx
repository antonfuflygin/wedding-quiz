'use client';

import { JoinForm } from '@/features/join-quiz';
import { AnswerForm, ChoiceAnswerForm } from '@/features/submit-answer';
import { QuestionType } from '@wedding-quiz/shared';
import { useQuizPlayer } from '../model/useQuizPlayer';
import { FinishedScreen } from './FinishedScreen';
import { QuestionHeader } from './QuestionHeader';
import { SubmittedScreen } from './SubmittedScreen';
import { TimeUpScreen } from './TimeUpScreen';
import { WaitingScreen } from './WaitingScreen';

interface QuizPlayerWidgetProps {
  slug: string;
}

export function QuizPlayerWidget({ slug }: QuizPlayerWidgetProps) {
  const player = useQuizPlayer(slug);

  if (player.screen === 'username') {
    return (
      <JoinForm
        username={player.username}
        onUsernameChange={player.setUsername}
        error={player.error}
        onSubmit={player.handleJoin}
      />
    );
  }

  const showQuestionHeader =
    player.currentQuestion &&
    player.screen !== 'waiting' &&
    player.screen !== 'finished';

  return (
    <main className="min-h-screen flex flex-col">
      {showQuestionHeader && player.currentQuestion && (
        <QuestionHeader
          question={player.currentQuestion}
          screen={player.screen}
          remainingSeconds={player.remainingSeconds}
        />
      )}

      <div className="flex-1 flex flex-col justify-center p-6 max-w-md mx-auto w-full">
        {player.screen === 'waiting' && (
          <WaitingScreen
            message={player.getWaitingMessage()}
            username={player.username}
            showWelcome={player.showWelcome}
          />
        )}

        {player.screen === 'active' && player.currentQuestion && (
          player.currentQuestion.type === QuestionType.CHOICE ? (
            <ChoiceAnswerForm
              options={player.currentQuestion.options}
              selectedOptionId={player.selectedOptionId}
              onSelectOption={player.handleSelectOption}
              onSubmit={player.handleSubmit}
            />
          ) : (
            <AnswerForm
              answerText={player.answerText}
              onAnswerTextChange={player.setAnswerText}
              onSubmit={player.handleSubmit}
            />
          )
        )}

        {player.screen === 'submitted' && <SubmittedScreen answerText={player.answerText} />}

        {player.screen === 'time_up' && <TimeUpScreen />}

        {player.screen === 'finished' && <FinishedScreen />}

        {player.error && <p className="text-red-500 text-sm text-center mt-4">{player.error}</p>}
      </div>
    </main>
  );
}
