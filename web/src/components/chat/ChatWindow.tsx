'use client';

import { useState } from 'react';
// Icons - using emoji for now instead of lucide-react
// import { Send, Paperclip, Smile, Phone, Video } from 'lucide-react';
import CallButton from '../call/CallButton';
import WebRTCCall from '../call/WebRTCCall';

interface ChatWindowProps {
  chatId: string;
}

export default function ChatWindow({ chatId }: ChatWindowProps) {
  const [message, setMessage] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');

  // Mock messages - replace with real data
  const messages = [
    { id: '1', text: 'Hello!', sender: 'other', time: '10:30' },
    { id: '2', text: 'Hi there!', sender: 'me', time: '10:31' },
    { id: '3', text: 'How are you?', sender: 'other', time: '10:32' },
  ];

  const handleSend = () => {
    if (!message.trim()) return;
    // Send message logic
    console.log('Sending:', message);
    setMessage('');
  };

  const handleCall = (userId: string, type: 'audio' | 'video') => {
    setCallType(type);
    setIsCalling(true);
  };

  const handleEndCall = () => {
    setIsCalling(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-telegram-bg">
      {/* Chat Header */}
      <div className="h-16 bg-telegram-secondary border-b border-gray-800 flex items-center justify-between px-6">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-telegram-primary rounded-full flex items-center justify-center text-white font-semibold mr-3">
            U
          </div>
          <div>
            <h2 className="text-white font-semibold">User Name</h2>
            <p className="text-gray-400 text-xs">last seen recently</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CallButton userId={chatId} type="audio" onCall={handleCall} />
          <CallButton userId={chatId} type="video" onCall={handleCall} />
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                msg.sender === 'me'
                  ? 'bg-telegram-primary text-white'
                  : 'bg-telegram-secondary text-white'
              }`}
            >
              <p>{msg.text}</p>
              <p
                className={`text-xs mt-1 ${
                  msg.sender === 'me' ? 'text-blue-100' : 'text-gray-400'
                }`}
              >
                {msg.time}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="h-16 bg-telegram-secondary border-t border-gray-800 flex items-center px-4 gap-2">
        <button className="p-2 hover:bg-telegram-bg rounded-lg transition-colors" title="Attach">
          <span className="text-gray-400 text-lg">📎</span>
        </button>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message..."
          className="flex-1 bg-telegram-bg border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-telegram-primary"
        />
        <button className="p-2 hover:bg-telegram-bg rounded-lg transition-colors" title="Emoji">
          <span className="text-gray-400 text-lg">😊</span>
        </button>
        <button
          onClick={handleSend}
          className="p-2 bg-telegram-primary hover:bg-telegram-hover rounded-lg transition-colors"
          title="Send"
        >
          <span className="text-white text-lg">➤</span>
        </button>
      </div>

      {/* Call Interface */}
      {isCalling && (
        <WebRTCCall
          userId={chatId}
          callType={callType}
          onEndCall={handleEndCall}
        />
      )}
    </div>
  );
}

