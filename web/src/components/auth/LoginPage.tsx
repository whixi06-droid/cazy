'use client';

import { useState } from 'react';
import QRLogin from './QRLogin';
import PhoneLogin from './PhoneLogin';
// Icons - using emoji
// import { QrCode, Phone } from 'lucide-react';

type LoginMethod = 'qr' | 'phone';

export default function LoginPage() {
  const [method, setMethod] = useState<LoginMethod>('qr');

  return (
    <div className="min-h-screen bg-telegram-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-telegram-text mb-2">Cazy</h1>
          <p className="text-gray-400">Decentralized Messaging</p>
        </div>

        {/* Login Card */}
        <div className="bg-telegram-secondary rounded-2xl p-8 shadow-2xl">
          {/* Method Selector */}
          <div className="flex gap-2 mb-6 bg-telegram-bg rounded-lg p-1">
            <button
              onClick={() => setMethod('qr')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg transition-all ${
                method === 'qr'
                  ? 'bg-telegram-primary text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="text-lg">📱</span>
              <span>QR Code</span>
            </button>
            <button
              onClick={() => setMethod('phone')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg transition-all ${
                method === 'phone'
                  ? 'bg-telegram-primary text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="text-lg">📞</span>
              <span>Phone</span>
            </button>
          </div>

          {/* Login Form */}
          {method === 'qr' ? <QRLogin /> : <PhoneLogin />}
        </div>

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm mt-6">
          By continuing, you agree to our Terms of Service
        </p>
      </div>
    </div>
  );
}

