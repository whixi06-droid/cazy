'use client';

import { useState } from 'react';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import { useAuthStore } from '@/lib/store/authStore';

export default function ChatInterface() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const { userId, logout } = useAuthStore();

  return (
    <div className="h-screen flex bg-telegram-bg">
      <ChatSidebar
        selectedChat={selectedChat}
        onSelectChat={setSelectedChat}
        onLogout={logout}
      />
      {selectedChat ? (
        <ChatWindow chatId={selectedChat} />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-400 mb-2">
              Select a chat
            </h2>
            <p className="text-gray-500">
              Choose a conversation from the sidebar
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

