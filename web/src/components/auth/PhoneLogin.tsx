'use client';

import { useState } from 'react';
import {
  sendPhoneCode,
  verifyPhoneCode,
  checkPhoneRegistered,
} from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
// Icons - using emoji
// import { Loader2, Phone, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const COUNTRY_CODES = [
  { code: '+84', country: 'Vietnam', flag: '🇻🇳' },
  { code: '+1', country: 'United States', flag: '🇺🇸' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
];

type Step = 'phone' | 'verification';

export default function PhoneLogin() {
  const [step, setStep] = useState<Step>('phone');
  const [countryCode, setCountryCode] = useState('+84');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const { setAuthenticated, setPhoneNumber: setPhone } = useAuthStore();
  const router = useRouter();

  const handleSendCode = async () => {
    if (!phoneNumber.trim()) {
      toast.error('Please enter your phone number');
      return;
    }

    setLoading(true);
    try {
      // Check if phone is registered
      const checkResponse = await checkPhoneRegistered(
        `${countryCode}${phoneNumber}`
      );

      if (!checkResponse.registered) {
        toast.error('Phone number not registered. Please use QR code to create account.');
        return;
      }

      // Send verification code
      const response = await sendPhoneCode({
        phoneNumber: phoneNumber.trim(),
        countryCode,
      });

      if (response.success) {
        setCodeSent(true);
        setStep('verification');
        setPhone(`${countryCode}${phoneNumber}`);
        toast.success('Verification code sent!');
      } else {
        toast.error(response.error || 'Failed to send code');
      }
    } catch (error: any) {
      console.error('Send code error:', error);
      toast.error(error.response?.data?.error || 'Failed to send code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim() || verificationCode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const response = await verifyPhoneCode({
        phoneNumber: `${countryCode}${phoneNumber}`,
        code: verificationCode.trim(),
      });

      if (response.success && response.userId) {
        setAuthenticated(response.userId);
        toast.success('Login successful!');
        router.push('/chat');
      } else {
        toast.error(response.error || 'Invalid verification code');
      }
    } catch (error: any) {
      console.error('Verify code error:', error);
      toast.error(error.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('phone');
    setCodeSent(false);
    setVerificationCode('');
  };

  if (step === 'verification') {
    return (
      <div>
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <span className="text-lg">←</span>
          <span>Back</span>
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white mb-2">
            Enter Verification Code
          </h2>
          <p className="text-gray-400 text-sm">
            We sent a code to {countryCode} {phoneNumber}
          </p>
        </div>

        <div className="mb-4">
          <input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            maxLength={6}
            className="w-full bg-telegram-bg border border-gray-700 rounded-lg px-4 py-3 text-white text-center text-2xl tracking-widest focus:outline-none focus:border-telegram-primary"
            autoFocus
          />
        </div>

        <button
          onClick={handleVerifyCode}
          disabled={loading || verificationCode.length !== 6}
          className="w-full bg-telegram-primary hover:bg-telegram-hover text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Verifying...</span>
            </>
          ) : (
            'Verify'
          )}
        </button>

        <button
          onClick={handleSendCode}
          disabled={loading}
          className="w-full mt-4 text-telegram-primary hover:text-telegram-hover text-sm transition-colors disabled:opacity-50"
        >
          Resend code
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2">
          Enter Your Phone
        </h2>
        <p className="text-gray-400 text-sm">
          We'll send you a verification code
        </p>
      </div>

      <div className="mb-4">
        <label className="block text-gray-400 text-sm mb-2">
          Country Code
        </label>
        <select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          className="w-full bg-telegram-bg border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-telegram-primary"
        >
          {COUNTRY_CODES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.flag} {country.country} {country.code}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6">
        <label className="block text-gray-400 text-sm mb-2">
          Phone Number
        </label>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-telegram-bg border border-gray-700 rounded-lg px-4 py-3 text-gray-400">
            <span className="text-lg">📞</span>
            <span>{countryCode}</span>
          </div>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
            placeholder="123456789"
            className="flex-1 bg-telegram-bg border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-telegram-primary"
            autoFocus
          />
        </div>
      </div>

      <button
        onClick={handleSendCode}
        disabled={loading || !phoneNumber.trim()}
        className="w-full bg-telegram-primary hover:bg-telegram-hover text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Sending...</span>
          </>
        ) : (
          'Next'
        )}
      </button>
    </div>
  );
}

