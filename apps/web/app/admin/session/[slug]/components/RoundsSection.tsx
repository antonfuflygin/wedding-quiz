import type { Question, Round, RoundWithQuestions } from '@wedding-quiz/shared';
import { RoundCard } from './RoundCard';

interface RoundsSectionProps {
  rounds: RoundWithQuestions[];
  sessionStatus: string;
  currentRound: Round | null;
  currentQuestion: Question | null;
  roundTitle: string;
  editingRoundId: string | null;
  editingQuestionId: string | null;
  editRoundTitle: string;
  editText: string;
  editDuration: number;
  addQuestionRoundId: string | null;
  questionText: string;
  duration: number;
  loading: boolean;
  onRoundTitleChange: (value: string) => void;
  onEditRoundTitleChange: (value: string) => void;
  onEditTextChange: (value: string) => void;
  onEditDurationChange: (value: number) => void;
  onQuestionTextChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onAddRound: (e: React.FormEvent) => void;
  onStartRound: (roundId: string) => void;
  onStartQuestion: (questionId: string) => void;
  onEditRound: (round: Round) => void;
  onDeleteRound: (round: Round) => void;
  onSaveRound: (roundId: string) => void;
  onCancelEditRound: () => void;
  onEditQuestion: (question: Question) => void;
  onDeleteQuestion: (question: Question) => void;
  onSaveQuestion: (questionId: string, roundId: string) => void;
  onCancelEditQuestion: () => void;
  onAddQuestion: (e: React.FormEvent, roundId: string) => void;
  onShowAddQuestion: (roundId: string) => void;
  onCancelAddQuestion: () => void;
}

export function RoundsSection({
  rounds,
  sessionStatus,
  currentRound,
  currentQuestion,
  roundTitle,
  editingRoundId,
  editingQuestionId,
  editRoundTitle,
  editText,
  editDuration,
  addQuestionRoundId,
  questionText,
  duration,
  loading,
  onRoundTitleChange,
  onEditRoundTitleChange,
  onEditTextChange,
  onEditDurationChange,
  onQuestionTextChange,
  onDurationChange,
  onAddRound,
  onStartRound,
  onStartQuestion,
  onEditRound,
  onDeleteRound,
  onSaveRound,
  onCancelEditRound,
  onEditQuestion,
  onDeleteQuestion,
  onSaveQuestion,
  onCancelEditQuestion,
  onAddQuestion,
  onShowAddQuestion,
  onCancelAddQuestion,
}: RoundsSectionProps) {
  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
      <h2 className="font-semibold text-base sm:text-lg mb-1">Раунды и вопросы</h2>
      <p className="text-sm text-stone-500 mb-4">
        Общий банк для всех сессий. Раунды запускаются вручную во время квиза.
      </p>

      {sessionStatus !== 'ACTIVE' && (
        <form onSubmit={onAddRound} className="flex flex-col gap-2 mb-6">
          <input
            value={roundTitle}
            onChange={(e) => onRoundTitleChange(e.target.value)}
            placeholder="Название раунда"
            className="w-full border rounded-lg px-4 py-3"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto sm:self-start bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
          >
            Добавить раунд
          </button>
        </form>
      )}

      <div className="space-y-4 md:space-y-6">
        {rounds.length === 0 ? (
          <p className="text-gray-400 text-sm">Раундов пока нет</p>
        ) : (
          rounds.map((round) => (
            <RoundCard
              key={round.id}
              round={round}
              sessionStatus={sessionStatus}
              currentRound={currentRound}
              currentQuestion={currentQuestion}
              editingRoundId={editingRoundId}
              editingQuestionId={editingQuestionId}
              editRoundTitle={editRoundTitle}
              editText={editText}
              editDuration={editDuration}
              addQuestionRoundId={addQuestionRoundId}
              questionText={questionText}
              duration={duration}
              loading={loading}
              onEditRoundTitleChange={onEditRoundTitleChange}
              onEditTextChange={onEditTextChange}
              onEditDurationChange={onEditDurationChange}
              onQuestionTextChange={onQuestionTextChange}
              onDurationChange={onDurationChange}
              onStartRound={onStartRound}
              onStartQuestion={onStartQuestion}
              onEditRound={onEditRound}
              onDeleteRound={onDeleteRound}
              onSaveRound={onSaveRound}
              onCancelEditRound={onCancelEditRound}
              onEditQuestion={onEditQuestion}
              onDeleteQuestion={onDeleteQuestion}
              onSaveQuestion={onSaveQuestion}
              onCancelEditQuestion={onCancelEditQuestion}
              onAddQuestion={onAddQuestion}
              onShowAddQuestion={onShowAddQuestion}
              onCancelAddQuestion={onCancelAddQuestion}
            />
          ))
        )}
      </div>
    </section>
  );
}
