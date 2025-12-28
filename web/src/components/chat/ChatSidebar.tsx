'use client';

import { useState } from 'react';
// Icons - using emoji for now
// import { Search, MessageCircle, Settings, LogOut } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';

interface ChatSidebarProps {
  selectedChat: string | null;
  onSelectChat: (chatId: string) => void;
  onLogout: () => void;
}

export default function ChatSidebar({
  selectedChat,
  onSelectChat,
  onLogout,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { userId } = useAuthStore();

  // Mock chats - replace with real data
  const chats = [
    { id: '1', name: 'John Doe', lastMessage: 'Hello!', time: '10:30' },
    { id: '2', name: 'Jane Smith', lastMessage: 'How are you?', time: '09:15' },
    { id: '3', name: 'Group Chat', lastMessage: 'Meeting at 3pm', time: 'Yesterday' },
  ];

  const filteredChats = chats.filter((chat) =>
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-80 bg-telegram-secondary flex flex-col border-r border-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold text-white">Cazy</h1>
          <button
            onClick={onLogout}
            className="p-2 hover:bg-telegram-bg rounded-lg transition-colors"
            title="Logout"
          >
            <span className="text-gray-400 text-lg">🚪</span>
          </button>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-telegram-bg border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-telegram-primary"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.map((chat) => (
          <button
            key={chat.id}
            onClick={() => onSelectChat(chat.id)}
            className={`w-full p-4 hover:bg-telegram-bg transition-colors text-left border-b border-gray-800 ${
              selectedChat === chat.id ? 'bg-telegram-bg' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-telegram-primary rounded-full flex items-center justify-center text-white font-semibold">
                {chat.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-white font-medium truncate">
                    {chat.name}
                  </h3>
                  <span className="text-gray-500 text-xs ml-2">{chat.time}</span>
                </div>
                <p className="text-gray-400 text-sm truncate">
                  {chat.lastMessage}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

