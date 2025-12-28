'use client';

interface CallButtonProps {
  userId: string;
  type: 'audio' | 'video';
  onCall: (userId: string, type: 'audio' | 'video') => void;
}

export default function CallButton({ userId, type, onCall }: CallButtonProps) {
  const color = type === 'video' ? 'bg-green-600' : 'bg-blue-600';
  const icon = type === 'video' ? '📹' : '📞';

  return (
    <button
      onClick={() => onCall(userId, type)}
      className={`${color} hover:opacity-80 text-white p-3 rounded-full transition-opacity text-lg`}
      title={type === 'video' ? 'Video call' : 'Voice call'}
    >
      {icon}
    </button>
  );
}

