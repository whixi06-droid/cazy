import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface QRLoginResponse {
  token: string;
  qrCode: string;
  expiresAt: number;
}

export interface PhoneLoginRequest {
  phoneNumber: string;
  countryCode: string;
}

export interface PhoneVerificationRequest {
  phoneNumber: string;
  code: string;
}

export interface AuthResponse {
  success: boolean;
  userId?: string;
  token?: string;
  error?: string;
}

/**
 * Request QR code for login
 */
export async function requestQRCode(): Promise<QRLoginResponse> {
  const response = await axios.post(`${API_URL}/api/auth/qr/request`);
  return response.data;
}

/**
 * Check QR code status
 */
export async function checkQRStatus(token: string): Promise<AuthResponse> {
  const response = await axios.get(`${API_URL}/api/auth/qr/status`, {
    params: { token },
  });
  return response.data;
}

/**
 * Send verification code to phone
 */
export async function sendPhoneCode(
  data: PhoneLoginRequest
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const response = await axios.post(`${API_URL}/api/auth/phone/send`, data);
  return response.data;
}

/**
 * Verify phone code and login
 */
export async function verifyPhoneCode(
  data: PhoneVerificationRequest
): Promise<AuthResponse> {
  const response = await axios.post(`${API_URL}/api/auth/phone/verify`, data);
  return response.data;
}

/**
 * Check if phone number is registered
 */
export async function checkPhoneRegistered(
  phoneNumber: string
): Promise<{ registered: boolean }> {
  const response = await axios.get(`${API_URL}/api/auth/phone/check`, {
    params: { phoneNumber },
  });
  return response.data;
}

