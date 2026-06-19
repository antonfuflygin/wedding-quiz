'use client';

import { useParams } from 'next/navigation';
import { CleanupSection } from './components/CleanupSection';
import { CurrentQuestionBanner } from './components/CurrentQuestionBanner';
import { CurrentRoundBanner } from './components/CurrentRoundBanner';
import { LiveAnswersSection } from './components/LiveAnswersSection';
import { MobileQuizControlsBar, QuizControlsPanel } from './components/QuizControlsPanel';
import { PlayerLinkSection } from './components/PlayerLinkSection';
import { PlayersList } from './components/PlayersList';
import { RoundsSection } from './components/RoundsSection';
import { SessionHeader } from './components/SessionHeader';
import { SummarySection } from './components/SummarySection';
import { useAdminSession } from './hooks/useAdminSession';

export default function AdminSessionPage() {
  const params = useParams();
  const slug = params.slug as string;
  const session = useAdminSession(slug);

  const hasQuizControls =
    session.sessionStatus === 'WAITING' || session.sessionStatus === 'ACTIVE';

  const quizControlProps = {
    sessionStatus: session.sessionStatus,
    roundsWithQuestions: session.roundsWithQuestions,
    currentRound: session.currentRound,
    currentQuestion: session.currentQuestion,
    onStartQuiz: session.handleStartQuiz,
    onEndQuiz: session.handleEndQuiz,
    onStartRound: session.handleStartRound,
    onEndRound: session.handleEndRound,
    onEndQuestion: session.handleEndQuestion,
  };

  return (
    <main
      className={`min-h-screen p-3 sm:p-4 md:p-8 max-w-6xl mx-auto ${
        hasQuizControls ? 'pb-32 md:pb-8' : ''
      }`}
    >
      <SessionHeader
        slug={session.slug}
        sessionStatus={session.sessionStatus}
        currentRound={session.currentRound}
      />

      {session.currentQuestion && (
        <CurrentQuestionBanner
          question={session.currentQuestion}
          remainingSeconds={session.remainingSeconds}
        />
      )}

      {session.currentRound && !session.currentQuestion && (
        <CurrentRoundBanner round={session.currentRound} />
      )}

      <PlayerLinkSection
        playerUrl={session.playerUrl}
        copied={session.copied}
        onCopy={session.copyLink}
      />

      <div className="grid md:grid-cols-2 gap-4 md:gap-6 mb-4 md:mb-6">
        <PlayersList players={session.players} />
        <QuizControlsPanel className="hidden md:block" {...quizControlProps} />
      </div>

      <LiveAnswersSection answers={session.answers} />

      <RoundsSection
        rounds={session.rounds}
        sessionStatus={session.sessionStatus}
        currentRound={session.currentRound}
        currentQuestion={session.currentQuestion}
        roundTitle={session.roundTitle}
        editingRoundId={session.editingRoundId}
        editingQuestionId={session.editingQuestionId}
        editRoundTitle={session.editRoundTitle}
        editText={session.editText}
        editDuration={session.editDuration}
        addQuestionRoundId={session.addQuestionRoundId}
        questionText={session.questionText}
        duration={session.duration}
        loading={session.loading}
        onRoundTitleChange={session.setRoundTitle}
        onEditRoundTitleChange={session.setEditRoundTitle}
        onEditTextChange={session.setEditText}
        onEditDurationChange={session.setEditDuration}
        onQuestionTextChange={session.setQuestionText}
        onDurationChange={session.setDuration}
        onAddRound={session.addRound}
        onStartRound={session.handleStartRound}
        onStartQuestion={session.handleStartQuestion}
        onEditRound={session.startEditRound}
        onDeleteRound={session.handleDeleteRound}
        onSaveRound={session.saveEditRound}
        onCancelEditRound={session.cancelEditRound}
        onEditQuestion={session.startEditQuestion}
        onDeleteQuestion={session.handleDeleteQuestion}
        onSaveQuestion={session.saveEditQuestion}
        onCancelEditQuestion={session.cancelEditQuestion}
        onAddQuestion={session.addQuestion}
        onShowAddQuestion={session.setAddQuestionRoundId}
        onCancelAddQuestion={session.cancelAddQuestion}
      />

      <CleanupSection loading={session.cleanupLoading} onCleanup={session.handleCleanup} />

      {session.summary && <SummarySection summary={session.summary} />}

      {hasQuizControls && <MobileQuizControlsBar {...quizControlProps} />}
    </main>
  );
}
