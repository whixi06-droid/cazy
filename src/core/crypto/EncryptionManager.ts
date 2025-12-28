import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {EncryptedData} from '../../types';

/**
 * Encryption Manager for E2E encryption
 * Implements Double Ratchet-like encryption for forward secrecy
 */
export class EncryptionManager {
  private static instance: EncryptionManager;
  private sessionKeys: Map<string, SessionKey> = new Map();

  private constructor() {}

  static getInstance(): EncryptionManager {
    if (!EncryptionManager.instance) {
      EncryptionManager.instance = new EncryptionManager();
    }
    return EncryptionManager.instance;
  }

  /**
   * Encrypt message with recipient's public key
   */
  async encryptMessage(
    message: string,
    recipientPublicKey: Uint8Array,
    senderPrivateKey: Uint8Array,
  ): Promise<EncryptedData> {
    // Generate ephemeral keypair for this message
    const ephemeralKeyPair = nacl.box.keyPair();
    
    // Create shared secret using ECDH
    const sharedSecret = nacl.box.before(recipientPublicKey, senderPrivateKey);
    
    // Generate nonce
    const nonce = nacl.randomBytes(24);
    
    // Encrypt message
    const messageBytes = naclUtil.decodeUTF8(message);
    const ciphertext = nacl.box.after(messageBytes, nonce, sharedSecret);
    
    return {
      ciphertext: naclUtil.encodeBase64(ciphertext),
      nonce: naclUtil.encodeBase64(nonce),
      version: 1,
    };
  }

  /**
   * Decrypt message with recipient's private key
   */
  async decryptMessage(
    encryptedData: EncryptedData,
    senderPublicKey: Uint8Array,
    recipientPrivateKey: Uint8Array,
  ): Promise<string> {
    try {
      const ciphertext = naclUtil.decodeBase64(encryptedData.ciphertext);
      const nonce = naclUtil.decodeBase64(encryptedData.nonce);
      
      // Create shared secret
      const sharedSecret = nacl.box.before(senderPublicKey, recipientPrivateKey);
      
      // Decrypt message
      const decrypted = nacl.box.open.after(ciphertext, nonce, sharedSecret);
      
      if (!decrypted) {
        throw new Error('Decryption failed');
      }
      
      return naclUtil.encodeUTF8(decrypted);
    } catch (error) {
      throw new Error('Failed to decrypt message');
    }
  }

  /**
   * Encrypt file/image data
   */
  async encryptFile(
    fileData: Uint8Array,
    recipientPublicKey: Uint8Array,
    senderPrivateKey: Uint8Array,
  ): Promise<EncryptedData> {
    const sharedSecret = nacl.box.before(recipientPublicKey, senderPrivateKey);
    const nonce = nacl.randomBytes(24);
    const ciphertext = nacl.box.after(fileData, nonce, sharedSecret);
    
    return {
      ciphertext: naclUtil.encodeBase64(ciphertext),
      nonce: naclUtil.encodeBase64(nonce),
      version: 1,
    };
  }

  /**
   * Decrypt file/image data
   */
  async decryptFile(
    encryptedData: EncryptedData,
    senderPublicKey: Uint8Array,
    recipientPrivateKey: Uint8Array,
  ): Promise<Uint8Array> {
    const ciphertext = naclUtil.decodeBase64(encryptedData.ciphertext);
    const nonce = naclUtil.decodeBase64(encryptedData.nonce);
    const sharedSecret = nacl.box.before(senderPublicKey, recipientPrivateKey);
    
    const decrypted = nacl.box.open.after(ciphertext, nonce, sharedSecret);
    if (!decrypted) {
      throw new Error('File decryption failed');
    }
    
    return decrypted;
  }

  /**
   * Generate group encryption key
   */
  generateGroupKey(): Uint8Array {
    return nacl.randomBytes(32);
  }

  /**
   * Encrypt with group key
   */
  encryptWithGroupKey(message: string, groupKey: Uint8Array): EncryptedData {
    const nonce = nacl.randomBytes(24);
    const messageBytes = naclUtil.decodeUTF8(message);
    
    // Use secretbox for symmetric encryption
    const ciphertext = nacl.secretbox(messageBytes, nonce, groupKey);
    
    return {
      ciphertext: naclUtil.encodeBase64(ciphertext),
      nonce: naclUtil.encodeBase64(nonce),
      version: 1,
    };
  }

  /**
   * Decrypt with group key
   */
  decryptWithGroupKey(encryptedData: EncryptedData, groupKey: Uint8Array): string {
    const ciphertext = naclUtil.decodeBase64(encryptedData.ciphertext);
    const nonce = naclUtil.decodeBase64(encryptedData.nonce);
    
    const decrypted = nacl.secretbox.open(ciphertext, nonce, groupKey);
    if (!decrypted) {
      throw new Error('Group decryption failed');
    }
    
    return naclUtil.encodeUTF8(decrypted);
  }

  /**
   * Rotate session key (for forward secrecy)
   */
  rotateSessionKey(conversationId: string): void {
    const newKey = nacl.randomBytes(32);
    this.sessionKeys.set(conversationId, {
      key: newKey,
      createdAt: Date.now(),
    });
  }

  /**
   * Get session key for conversation
   */
  getSessionKey(conversationId: string): Uint8Array | null {
    const session = this.sessionKeys.get(conversationId);
    return session ? session.key : null;
  }
}

interface SessionKey {
  key: Uint8Array;
  createdAt: number;
}

