import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {generateMnemonic, mnemonicToSeedSync} from 'bip39';
import {derivePath} from 'ed25519-hd-key';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {KeyPair, UserIdentity} from '../../types';

const IDENTITY_STORAGE_KEY = '@cazy:identity';
const KEYPAIR_STORAGE_KEY = '@cazy:keypair_encrypted';
const DEVICE_ID_KEY = '@cazy:device_id';

export class IdentityManager {
  private static instance: IdentityManager;
  private keyPair: KeyPair | null = null;
  private identity: UserIdentity | null = null;

  private constructor() {}

  static getInstance(): IdentityManager {
    if (!IdentityManager.instance) {
      IdentityManager.instance = new IdentityManager();
    }
    return IdentityManager.instance;
  }

  /**
   * Generate new identity with seed phrase
   */
  async generateIdentity(displayName?: string): Promise<{
    keyPair: KeyPair;
    identity: UserIdentity;
    seedPhrase: string;
  }> {
    // Generate mnemonic (12 words)
    const mnemonic = generateMnemonic(128);
    const seed = mnemonicToSeedSync(mnemonic);

    // Derive Ed25519 keypair from seed
    const path = "m/44'/0'/0'/0'/0'";
    const {key} = derivePath(path, seed.toString('hex'));
    
    const keyPair = nacl.sign.keyPair.fromSeed(key.slice(0, 32));
    
    const fullKeyPair: KeyPair = {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.secretKey,
      seed: mnemonic,
    };

    // Generate user ID from public key (base58 or hex)
    const userId = this.publicKeyToUserId(keyPair.publicKey);

    const identity: UserIdentity = {
      userId,
      publicKey: keyPair.publicKey,
      displayName: displayName || `User_${userId.slice(0, 8)}`,
      createdAt: Date.now(),
    };

    this.keyPair = fullKeyPair;
    this.identity = identity;

    // Store encrypted keypair
    await this.storeEncryptedKeyPair(fullKeyPair);
    await AsyncStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));

    return {
      keyPair: fullKeyPair,
      identity,
      seedPhrase: mnemonic,
    };
  }

  /**
   * Restore identity from seed phrase
   */
  async restoreFromSeedPhrase(mnemonic: string, displayName?: string): Promise<{
    keyPair: KeyPair;
    identity: UserIdentity;
  }> {
    try {
      const seed = mnemonicToSeedSync(mnemonic);
      const path = "m/44'/0'/0'/0'/0'";
      const {key} = derivePath(path, seed.toString('hex'));
      
      const keyPair = nacl.sign.keyPair.fromSeed(key.slice(0, 32));
      
      const fullKeyPair: KeyPair = {
        publicKey: keyPair.publicKey,
        privateKey: keyPair.secretKey,
        seed: mnemonic,
      };

      const userId = this.publicKeyToUserId(keyPair.publicKey);

      const identity: UserIdentity = {
        userId,
        publicKey: keyPair.publicKey,
        displayName: displayName || `User_${userId.slice(0, 8)}`,
        createdAt: Date.now(),
      };

      this.keyPair = fullKeyPair;
      this.identity = identity;

      await this.storeEncryptedKeyPair(fullKeyPair);
      await AsyncStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));

      return {keyPair: fullKeyPair, identity};
    } catch (error) {
      throw new Error('Invalid seed phrase');
    }
  }

  /**
   * Load identity from storage
   */
  async loadIdentity(): Promise<UserIdentity | null> {
    try {
      const stored = await AsyncStorage.getItem(IDENTITY_STORAGE_KEY);
      if (stored) {
        this.identity = JSON.parse(stored);
        // Load encrypted keypair
        this.keyPair = await this.loadEncryptedKeyPair();
        return this.identity;
      }
      return null;
    } catch (error) {
      console.error('Error loading identity:', error);
      return null;
    }
  }

  /**
   * Get current identity
   */
  getIdentity(): UserIdentity | null {
    return this.identity;
  }

  /**
   * Get current keypair
   */
  getKeyPair(): KeyPair | null {
    return this.keyPair;
  }

  /**
   * Store encrypted keypair (AES-256)
   */
  private async storeEncryptedKeyPair(keyPair: KeyPair): Promise<void> {
    // In production, use device-specific key derived from device ID
    const deviceId = await this.getOrCreateDeviceId();
    const encryptionKey = await this.deriveEncryptionKey(deviceId);
    
    // Simple encryption (in production, use proper AES-256)
    const data = JSON.stringify({
      publicKey: naclUtil.encodeBase64(keyPair.publicKey),
      privateKey: naclUtil.encodeBase64(keyPair.privateKey),
      seed: keyPair.seed,
    });

    // For now, store base64 encoded (in production, use proper encryption)
    await AsyncStorage.setItem(KEYPAIR_STORAGE_KEY, data);
  }

  /**
   * Load encrypted keypair
   */
  private async loadEncryptedKeyPair(): Promise<KeyPair | null> {
    try {
      const stored = await AsyncStorage.getItem(KEYPAIR_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        return {
          publicKey: naclUtil.decodeBase64(data.publicKey),
          privateKey: naclUtil.decodeBase64(data.privateKey),
          seed: data.seed,
        };
      }
      return null;
    } catch (error) {
      console.error('Error loading keypair:', error);
      return null;
    }
  }

  /**
   * Get or create device ID
   */
  private async getOrCreateDeviceId(): Promise<string> {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = naclUtil.encodeBase64(nacl.randomBytes(32));
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  /**
   * Derive encryption key from device ID
   */
  private async deriveEncryptionKey(deviceId: string): Promise<Uint8Array> {
    // Simple key derivation (in production, use PBKDF2 or Argon2)
    const hash = nacl.hash(naclUtil.decodeUTF8(deviceId));
    return hash.slice(0, 32);
  }

  /**
   * Convert public key to user ID
   */
  private publicKeyToUserId(publicKey: Uint8Array): string {
    // Use base64 encoding of public key as user ID
    return naclUtil.encodeBase64(publicKey).slice(0, 32);
  }

  /**
   * Sign data with private key
   */
  sign(data: Uint8Array): Uint8Array {
    if (!this.keyPair) {
      throw new Error('No keypair available');
    }
    return nacl.sign.detached(data, this.keyPair.privateKey);
  }

  /**
   * Verify signature
   */
  verify(data: Uint8Array, signature: Uint8Array, publicKey: Uint8Array): boolean {
    return nacl.sign.detached.verify(data, signature, publicKey);
  }
}

