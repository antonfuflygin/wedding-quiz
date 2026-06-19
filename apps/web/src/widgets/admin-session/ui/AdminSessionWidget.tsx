'use client';

import { AdminSessionProvider } from '../model/AdminSessionProvider';
import { AdminSessionEffects } from '../model/useAdminSessionEffects';
import { useAdminSession } from '../model/useAdminSession';
import { CleanupSection } from './CleanupSection';
import { CurrentQuestionBanner } from './CurrentQuestionBanner';
import { CurrentRoundBanner } from './CurrentRoundBanner';
import { LiveAnswersSection } from './LiveAnswersSection';
import { MobileQuizControlsBar, QuizControlsPanel } from './QuizControlsPanel';
import { PlayerLinkSection } from './PlayerLinkSection';
import { PlayersList } from './PlayersList';
import { RoundsSection } from './RoundsSection';
import { SessionHeader } from './SessionHeader';
import { SummarySection } from './SummarySection';

interface AdminSessionWidgetProps {
  slug: string;
}

export function AdminSessionWidget({ slug }: AdminSessionWidgetProps) {
  return (
    <AdminSessionProvider key={slug} slug={slug}>
      <AdminSessionEffects />
      <AdminSessionContent slug={slug} />
    </AdminSessionProvider>
  );
}

function AdminSessionContent({ slug }: AdminSessionWidgetProps) {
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
