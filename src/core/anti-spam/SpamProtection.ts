import {IdentityManager} from '../identity/IdentityManager';
import {DatabaseManager} from '../storage/DatabaseManager';
import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';

interface RateLimit {
  count: number;
  resetTime: number;
}

export class SpamProtection {
  private static instance: SpamProtection;
  private rateLimits: Map<string, RateLimit> = new Map();
  private reputationScores: Map<string, number> = new Map();
  private blocklist: Set<string> = new Set();

  private constructor() {}

  static getInstance(): SpamProtection {
    if (!SpamProtection.instance) {
      SpamProtection.instance = new SpamProtection();
    }
    return SpamProtection.instance;
  }

  /**
   * Check if action is allowed (rate limiting)
   */
  async checkRateLimit(userId: string, action: string, limit: number, windowMs: number): Promise<boolean> {
    const key = `${userId}:${action}`;
    const now = Date.now();
    
    const rateLimit = this.rateLimits.get(key);
    
    if (!rateLimit || now > rateLimit.resetTime) {
      // Reset or create new rate limit
      this.rateLimits.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return true;
    }
    
    if (rateLimit.count >= limit) {
      return false; // Rate limit exceeded
    }
    
    rateLimit.count += 1;
    return true;
  }

  /**
   * Proof of Work for posts (anti-spam)
   */
  async generateProofOfWork(difficulty: number = 2): Promise<string> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    
    if (!identity) {
      throw new Error('Identity not initialized');
    }

    let nonce = 0;
    const target = '0'.repeat(difficulty);
    
    while (true) {
      const data = `${identity.userId}:${Date.now()}:${nonce}`;
      const hash = naclUtil.encodeBase64(nacl.hash(naclUtil.decodeUTF8(data)));
      
      if (hash.startsWith(target)) {
        return nonce.toString();
      }
      
      nonce += 1;
      
      // Prevent infinite loop
      if (nonce > 1000000) {
        throw new Error('Proof of work timeout');
      }
    }
  }

  /**
   * Verify proof of work
   */
  verifyProofOfWork(userId: string, nonce: string, difficulty: number = 2): boolean {
    const data = `${userId}:${Date.now()}:${nonce}`;
    const hash = naclUtil.encodeBase64(nacl.hash(naclUtil.decodeUTF8(data)));
    const target = '0'.repeat(difficulty);
    
    return hash.startsWith(target);
  }

  /**
   * Adaptive difficulty based on network load
   */
  getAdaptiveDifficulty(baseDifficulty: number = 2, networkLoad: number = 0): number {
    // networkLoad: 0-1, where 1 is high load
    // Increase difficulty when network is under load
    if (networkLoad > 0.8) {
      return baseDifficulty + 1;
    } else if (networkLoad > 0.5) {
      return baseDifficulty;
    } else {
      return Math.max(1, baseDifficulty - 1);
    }
  }

  /**
   * Sybil resistance: Check if user is likely a Sybil
   */
  async checkSybil(userId: string, behavior: {
    messageCount: number;
    postCount: number;
    accountAge: number;
    reputation: number;
  }): Promise<boolean> {
    // Heuristic: New account with high activity is suspicious
    const accountAgeDays = behavior.accountAge / (24 * 60 * 60 * 1000);
    const activityRate = (behavior.messageCount + behavior.postCount) / Math.max(accountAgeDays, 1);
    
    // Threshold: > 100 actions per day for account < 7 days old
    if (accountAgeDays < 7 && activityRate > 100) {
      return true; // Likely Sybil
    }
    
    return false;
  }

  /**
   * Reputation decay over time
   */
  applyReputationDecay(userId: string, daysSinceActivity: number): void {
    const current = this.getReputation(userId);
    // Decay: -1 point per day of inactivity, minimum 0
    const decay = Math.min(daysSinceActivity, current);
    this.updateReputation(userId, -decay);
  }

  /**
   * Update reputation score
   */
  updateReputation(userId: string, delta: number): void {
    const current = this.reputationScores.get(userId) || 100;
    const newScore = Math.max(0, Math.min(1000, current + delta));
    this.reputationScores.set(userId, newScore);
  }

  /**
   * Get reputation score
   */
  getReputation(userId: string): number {
    return this.reputationScores.get(userId) || 100;
  }

  /**
   * Block user
   */
  blockUser(userId: string): void {
    this.blocklist.add(userId);
    this.updateReputation(userId, -50);
  }

  /**
   * Unblock user
   */
  unblockUser(userId: string): void {
    this.blocklist.delete(userId);
  }

  /**
   * Check if user is blocked
   */
  isBlocked(userId: string): boolean {
    return this.blocklist.has(userId);
  }

  /**
   * Check if post should be filtered (reputation-based)
   */
  shouldFilterPost(userId: string, minReputation: number = 50): boolean {
    if (this.isBlocked(userId)) {
      return true;
    }
    
    const reputation = this.getReputation(userId);
    return reputation < minReputation;
  }
}

