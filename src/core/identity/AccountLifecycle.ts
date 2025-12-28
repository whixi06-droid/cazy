import {IdentityManager} from './IdentityManager';
import {DatabaseManager} from '../storage/DatabaseManager';
import {UserIdentity} from '../../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCOUNT_STATE_KEY = '@cazy:account_state';
const DEVICE_ID_KEY = '@cazy:device_id';
const TRUSTED_DEVICES_KEY = '@cazy:trusted_devices';

export enum AccountState {
  UNINITIALIZED = 'uninitialized',
  INITIALIZED = 'initialized',
  ACTIVE = 'active',
  RECOVERED = 'recovered',
  REVOKED = 'revoked',
}

export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  trustedAt: number;
  trustLevel: 'full' | 'limited' | 'untrusted';
  lastSeen: number;
}

export class AccountLifecycle {
  private static instance: AccountLifecycle;

  private constructor() {}

  static getInstance(): AccountLifecycle {
    if (!AccountLifecycle.instance) {
      AccountLifecycle.instance = new AccountLifecycle();
    }
    return AccountLifecycle.instance;
  }

  /**
   * Get current account state
   */
  async getAccountState(): Promise<AccountState> {
    const state = await AsyncStorage.getItem(ACCOUNT_STATE_KEY);
    if (!state) {
      return AccountState.UNINITIALIZED;
    }
    return state as AccountState;
  }

  /**
   * Set account state
   */
  async setAccountState(state: AccountState): Promise<void> {
    await AsyncStorage.setItem(ACCOUNT_STATE_KEY, state);
  }

  /**
   * Initialize account (after seed backup confirmed)
   */
  async initializeAccount(): Promise<void> {
    await this.setAccountState(AccountState.INITIALIZED);
    await this.setAccountState(AccountState.ACTIVE);
  }

  /**
   * Mark account as recovered
   */
  async markRecovered(): Promise<void> {
    await this.setAccountState(AccountState.RECOVERED);
    await this.setAccountState(AccountState.ACTIVE);
  }

  /**
   * Revoke account (key compromised)
   */
  async revokeAccount(): Promise<void> {
    await this.setAccountState(AccountState.REVOKED);
    // Clear all data
    await this.clearAccountData();
  }

  /**
   * Get or create device ID
   */
  async getDeviceId(): Promise<string> {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = this.generateDeviceId();
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  /**
   * Generate device ID
   */
  private generateDeviceId(): string {
    // In production, use device-specific identifier
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get trusted devices
   */
  async getTrustedDevices(): Promise<DeviceInfo[]> {
    const devicesJson = await AsyncStorage.getItem(TRUSTED_DEVICES_KEY);
    if (!devicesJson) {
      return [];
    }
    return JSON.parse(devicesJson);
  }

  /**
   * Add trusted device
   */
  async addTrustedDevice(device: DeviceInfo): Promise<void> {
    const devices = await this.getTrustedDevices();
    devices.push(device);
    await AsyncStorage.setItem(TRUSTED_DEVICES_KEY, JSON.stringify(devices));
  }

  /**
   * Revoke device
   */
  async revokeDevice(deviceId: string): Promise<void> {
    const devices = await this.getTrustedDevices();
    const filtered = devices.filter(d => d.deviceId !== deviceId);
    await AsyncStorage.setItem(TRUSTED_DEVICES_KEY, JSON.stringify(filtered));
  }

  /**
   * Check if device is trusted
   */
  async isDeviceTrusted(deviceId: string): Promise<boolean> {
    const devices = await this.getTrustedDevices();
    return devices.some(d => d.deviceId === deviceId && d.trustLevel !== 'untrusted');
  }

  /**
   * Clear all account data
   */
  private async clearAccountData(): Promise<void> {
    const identityManager = IdentityManager.getInstance();
    // Clear identity
    await AsyncStorage.multiRemove([
      ACCOUNT_STATE_KEY,
      DEVICE_ID_KEY,
      TRUSTED_DEVICES_KEY,
      '@cazy:identity',
      '@cazy:keypair_encrypted',
    ]);

    // Clear database
    const db = DatabaseManager.getInstance();
    // Note: In production, implement proper database clearing
  }

  /**
   * Export account data
   */
  async exportAccount(password: string): Promise<string> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const keyPair = identityManager.getKeyPair();

    if (!identity || !keyPair) {
      throw new Error('No account to export');
    }

    // In production, encrypt with password using PBKDF2
    const exportData = {
      version: 1,
      exportedAt: Date.now(),
      identity: {
        userId: identity.userId,
        publicKey: Array.from(keyPair.publicKey),
        displayName: identity.displayName,
      },
      // Note: In production, include encrypted private key
    };

    return JSON.stringify(exportData);
  }

  /**
   * Import account data
   */
  async importAccount(exportData: string, password: string): Promise<void> {
    const data = JSON.parse(exportData);
    
    // In production, decrypt with password
    // For now, assume data is in plain text (development only)
    
    // Restore identity
    const identityManager = IdentityManager.getInstance();
    // Note: In production, restore from encrypted data
  }
}

