'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { requestQRCode, checkQRStatus } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
// Icons - using emoji
// import { Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

export default function QRLogin() {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(true);
  const { setAuthenticated, setQrToken } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    loadQRCode();
  }, []);

  useEffect(() => {
    if (!token) return;

    const interval = setInterval(async () => {
      try {
        const response = await checkQRStatus(token);
        if (response.success && response.userId) {
          setAuthenticated(response.userId);
          setQrToken(token);
          toast.success('Login successful!');
          router.push('/chat');
        }
      } catch (error) {
        console.error('QR check error:', error);
      }
    }, 2000); // Check every 2 seconds

    return () => clearInterval(interval);
  }, [token, setAuthenticated, setQrToken, router]);

  const loadQRCode = async () => {
    try {
      setLoading(true);
      const response = await requestQRCode();
      setQrCode(response.qrCode);
      setToken(response.token);
      setScanning(true);
    } catch (error) {
      console.error('QR code error:', error);
      toast.error('Failed to load QR code');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadQRCode();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="w-12 h-12 border-4 border-telegram-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-400">Generating QR code...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="mb-6 text-center">
        <h2 className="text-xl font-semibold text-white mb-2">
          Scan QR Code
        </h2>
        <p className="text-gray-400 text-sm">
          Open Cazy on your phone and scan this code
        </p>
      </div>

      <div className="relative bg-white p-4 rounded-xl mb-6">
        {qrCode && (
          <QRCodeSVG
            value={qrCode}
            size={256}
            level="H"
            includeMargin={false}
          />
        )}
        {scanning && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 rounded-xl">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-telegram-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Waiting for scan...</p>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={handleRefresh}
        className="flex items-center gap-2 text-telegram-primary hover:text-telegram-hover transition-colors"
      >
        <span className="text-sm">🔄</span>
        <span>Refresh QR Code</span>
      </button>

      <p className="text-gray-500 text-xs mt-4 text-center">
        QR code expires in 5 minutes
      </p>
    </div>
  );
}

