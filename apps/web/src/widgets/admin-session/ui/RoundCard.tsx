'use client';

import type { RoundWithQuestions } from '@wedding-quiz/shared';
import { QuestionFormFields } from '@/features/manage-rounds/ui/QuestionFormFields';
import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { IconActionButtons } from './IconActionButtons';
import { PlaybackButton } from './PlaybackButton';
import { QuestionItem } from './QuestionItem';
import { RoundAnswersTable } from './RoundAnswersTable';

interface RoundCardProps {
  round: RoundWithQuestions;
}

export function RoundCard({ round }: RoundCardProps) {
  const {
    sessionStatus,
    currentRound,
    currentQuestion,
    activeRound,
    activeQuestion,
    roundAutoPlay,
    editor,
    loading,
    setEditorField,
    handleStartRound,
    handleEndRound,
    handleStartQuestion,
    handleEndQuestion,
    handleSetActivePosition,
    startEditRound,
    handleDeleteRound,
    saveEditRound,
    cancelEditRound,
    startEditQuestion,
    handleDeleteQuestion,
    saveEditQuestion,
    cancelEditQuestion,
    addQuestion,
    cancelAddQuestion,
    setQuestionType,
    setQuestionOption,
    addQuestionOption,
    removeQuestionOption,
  } = useAdminSessionStore(
    useShallow((s) => ({
      sessionStatus: s.sessionStatus,
      currentRound: s.currentRound,
      currentQuestion: s.currentQuestion,
      activeRound: s.activeRound,
      activeQuestion: s.activeQuestion,
      roundAutoPlay: s.roundAutoPlay,
      editor: s.editor,
      loading: s.loading,
      setEditorField: s.setEditorField,
      handleStartRound: s.handleStartRound,
      handleEndRound: s.handleEndRound,
      handleStartQuestion: s.handleStartQuestion,
      handleEndQuestion: s.handleEndQuestion,
      handleSetActivePosition: s.handleSetActivePosition,
      startEditRound: s.startEditRound,
      handleDeleteRound: s.handleDeleteRound,
      saveEditRound: s.saveEditRound,
      cancelEditRound: s.cancelEditRound,
      startEditQuestion: s.startEditQuestion,
      handleDeleteQuestion: s.handleDeleteQuestion,
      saveEditQuestion: s.saveEditQuestion,
      cancelEditQuestion: s.cancelEditQuestion,
      addQuestion: s.addQuestion,
      cancelAddQuestion: s.cancelAddQuestion,
      setQuestionType: s.setQuestionType,
      setQuestionOption: s.setQuestionOption,
      addQuestionOption: s.addQuestionOption,
      removeQuestionOption: s.removeQuestionOption,
    })),
  );

  const isEditingRound = editor.editingRoundId === round.id && sessionStatus !== 'ACTIVE';
  const isRunningRound = currentRound?.id === round.id;
  const isActiveRound = activeRound?.id === round.id;
  const canSelectActive = sessionStatus === 'WAITING' && round.questions.length > 0;
  const showRoundPlayback =
    sessionStatus === 'ACTIVE' &&
    round.questions.length > 0 &&
    (!currentRound || isRunningRound);

  return (
    <div
      className={`border rounded-xl overflow-hidden ${
        isRunningRound
          ? 'border-green-500 ring-2 ring-green-200'
          : isActiveRound
            ? 'border-primary-400 ring-2 ring-primary-100'
            : 'border-primary-100'
      }`}
    >
      <div
        className={`border-b p-3 sm:p-4 ${
          isRunningRound
            ? 'border-green-200 bg-green-50'
            : isActiveRound
              ? 'border-primary-200 bg-primary-50'
              : 'border-primary-100 bg-primary-50'
        }`}
      >
        {isEditingRound ? (
          <div className="flex flex-col gap-2">
            <input
              value={editor.editRoundTitle}
              onChange={(e) => setEditorField('editRoundTitle', e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => saveEditRound(round.id)}
                className="w-full text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={cancelEditRound}
                className="w-full text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <button
              type="button"
              disabled={!canSelectActive}
              onClick={() => handleSetActivePosition(round.id)}
              className={`flex flex-col gap-0.5 min-w-0 flex-1 text-left ${
                canSelectActive ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <span className="text-gray-400 text-xs flex items-center gap-2">
                Раунд #{round.order}
                {isRunningRound && (
                  <span className="text-green-700 font-medium">Идёт сейчас</span>
                )}
                {!isRunningRound && isActiveRound && (
                  <span className="text-primary-600 font-medium">Активный</span>
                )}
                {isRunningRound && roundAutoPlay && (
                  <span className="text-amber-700 font-medium">Автопрокрутка</span>
                )}
              </span>
              <span className="font-semibold text-base sm:text-lg break-words">{round.title}</span>
              <span className="text-gray-400 text-xs">({round.questions.length} вопр.)</span>
            </button>
            {showRoundPlayback && (
              <PlaybackButton
                isRunning={isRunningRound}
                onPlay={() => handleStartRound(round.id)}
                onPause={handleEndRound}
                playLabel="Запустить раунд"
                pauseLabel="Завершить раунд"
                variant="round"
              />
            )}
            {sessionStatus !== 'ACTIVE' && (
              <IconActionButtons
                editLabel="Изменить раунд"
                deleteLabel="Удалить раунд"
                onEdit={() => startEditRound(round)}
                onDelete={() => handleDeleteRound(round)}
              />
            )}
          </div>
        )}
      </div>

      <div className="bg-stone-50">
        <ul className="divide-y divide-stone-200">
          {round.questions.map((q) => (
            <li key={q.id} className="flex flex-col gap-2 p-3 sm:p-4">
              <QuestionItem
                question={q}
                sessionStatus={sessionStatus}
                isRunning={currentQuestion?.id === q.id}
                isActive={activeQuestion?.id === q.id}
                hasCurrentQuestion={!!currentQuestion}
                roundAutoPlay={roundAutoPlay}
                canSelectActive={canSelectActive}
                isEditing={editor.editingQuestionId === q.id}
                editText={editor.editText}
                editDuration={editor.editDuration}
                editQuestionType={editor.editQuestionType}
                editQuestionOptions={editor.editQuestionOptions}
                editImageUrl={editor.editQuestionImageUrl}
                editHideTextFromPlayers={editor.editHideTextFromPlayers}
                onEditTextChange={(value) => setEditorField('editText', value)}
                onEditDurationChange={(value) => setEditorField('editDuration', value)}
                onEditQuestionTypeChange={(type) => setQuestionType(type, 'edit')}
                onEditOptionChange={(index, value) => setQuestionOption(index, value, 'edit')}
                onEditImageChange={(value) => setEditorField('editQuestionImageUrl', value)}
                onEditHideTextChange={(value) => setEditorField('editHideTextFromPlayers', value)}
                onAddEditOption={() => addQuestionOption('edit')}
                onRemoveEditOption={(index) => removeQuestionOption(index, 'edit')}
                onSelectActive={() => handleSetActivePosition(round.id, q.id)}
                onStart={() => handleStartQuestion(q.id)}
                onPause={handleEndQuestion}
                onEdit={() => startEditQuestion(q)}
                onDelete={() => handleDeleteQuestion(q)}
                onSave={() => saveEditQuestion(q.id, round.id)}
                onCancelEdit={cancelEditQuestion}
              />
            </li>
          ))}
        </ul>

        {sessionStatus !== 'ACTIVE' && (
          <div
            className={`px-3 sm:px-4 pb-3 sm:pb-4${round.questions.length === 0 ? ' pt-3 sm:pt-4' : ''}`}
          >
            {editor.addQuestionRoundId === round.id ? (
              <form onSubmit={(e) => addQuestion(e, round.id)} className="flex flex-col gap-2">
                <QuestionFormFields
                  text={editor.questionText}
                  duration={editor.duration}
                  type={editor.questionType}
                  options={editor.questionOptions}
                  imageUrl={editor.questionImageUrl}
                  hideTextFromPlayers={editor.hideTextFromPlayers}
                  onTextChange={(value) => setEditorField('questionText', value)}
                  onDurationChange={(value) => setEditorField('duration', value)}
                  onTypeChange={(type) => setQuestionType(type, 'add')}
                  onOptionChange={(index, value) => setQuestionOption(index, value, 'add')}
                  onImageChange={(value) => setEditorField('questionImageUrl', value)}
                  onHideTextChange={(value) => setEditorField('hideTextFromPlayers', value)}
                  onAddOption={() => addQuestionOption('add')}
                  onRemoveOption={(index) => removeQuestionOption(index, 'add')}
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
                  >
                    Добавить
                  </button>
                  <button
                    type="button"
                    onClick={cancelAddQuestion}
                    className="w-full border border-stone-300 px-4 py-3 rounded-lg hover:bg-stone-50 min-h-11"
                  >
                    Отмена
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setEditorField('addQuestionRoundId', round.id)}
                className="w-full sm:w-auto text-sm text-primary-600 hover:text-primary-700 py-2 font-medium"
              >
                + Добавить вопрос
              </button>
            )}
          </div>
        )}
      </div>

      <RoundAnswersTable round={round} />
    </div>
  );
}
