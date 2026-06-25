type WaitingScreenProps = {
  message: string;
  username: string;
  showWelcome: boolean;
};

export function WaitingScreen({ message, username, showWelcome }: WaitingScreenProps) {
  return (
    <div className="text-center">
      <div className="animate-pulse text-6xl mb-4">💍</div>
      <p className="text-xl text-gray-600">{message}</p>
      {showWelcome && (
        <p className="text-sm text-gray-400 mt-2">Привет, {username}!</p>
      )}
    </div>
  );
}
