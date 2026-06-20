import { Pause, Play } from 'lucide-react';

type PlaybackButtonProps = {
  isRunning: boolean;
  onPlay: () => void;
  onPause: () => void;
  playLabel: string;
  pauseLabel: string;
  variant?: 'round' | 'question';
};

const variantClass = {
  round: {
    play: 'bg-green-600 hover:bg-green-700',
    pause: 'bg-amber-500 hover:bg-amber-600',
  },
  question: {
    play: 'bg-primary-500 hover:bg-primary-600',
    pause: 'bg-orange-500 hover:bg-orange-600',
  },
};

export function PlaybackButton({
  isRunning,
  onPlay,
  onPause,
  playLabel,
  pauseLabel,
  variant = 'question',
}: PlaybackButtonProps) {
  const colors = isRunning ? variantClass[variant].pause : variantClass[variant].play;

  return (
    <button
      type="button"
      onClick={isRunning ? onPause : onPlay}
      aria-label={isRunning ? pauseLabel : playLabel}
      title={isRunning ? pauseLabel : playLabel}
      className={`shrink-0 w-8 h-8 p-1.5 rounded flex items-center justify-center text-white ${colors}`}
    >
      {isRunning ? (
        <Pause className="w-4 h-4" fill="currentColor" />
      ) : (
        <Play className="w-4 h-4" fill="currentColor" />
      )}
    </button>
  );
}
