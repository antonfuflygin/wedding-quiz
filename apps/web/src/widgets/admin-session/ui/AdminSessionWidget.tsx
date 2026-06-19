'use client';

import { useShallow } from 'zustand/react/shallow';
import { AdminSessionProvider } from '../model/AdminSessionProvider';
import { AdminSessionEffects } from '../model/useAdminSessionEffects';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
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
      <AdminSessionContent />
    </AdminSessionProvider>
  );
}

function AdminSessionContent() {
  const { sessionStatus, currentQuestion, currentRound } = useAdminSessionStore(
    useShallow((s) => ({
      sessionStatus: s.sessionStatus,
      currentQuestion: s.currentQuestion,
      currentRound: s.currentRound,
    })),
  );

  const hasQuizControls = sessionStatus === 'WAITING' || sessionStatus === 'ACTIVE';

  return (
    <main
      className={`min-h-screen p-3 sm:p-4 md:p-8 max-w-6xl mx-auto ${
        hasQuizControls ? 'pb-32 md:pb-8' : ''
      }`}
    >
      <SessionHeader />

      {currentQuestion && <CurrentQuestionBanner />}

      {currentRound && !currentQuestion && <CurrentRoundBanner />}

      <PlayerLinkSection />

      <div className="grid md:grid-cols-2 gap-4 md:gap-6 mb-4 md:mb-6">
        <PlayersList />
        <QuizControlsPanel className="hidden md:block" />
      </div>

      <LiveAnswersSection />

      <RoundsSection />

      <CleanupSection />

      <SummarySection />

      {hasQuizControls && <MobileQuizControlsBar />}
    </main>
  );
}
