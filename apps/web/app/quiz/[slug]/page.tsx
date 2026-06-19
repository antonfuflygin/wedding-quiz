'use client';

import { useParams } from 'next/navigation';
import { QuizPlayerWidget } from '@/widgets/quiz-player';

export default function Page() {
  const { slug } = useParams();
  return <QuizPlayerWidget slug={slug as string} />;
}
