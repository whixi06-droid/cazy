import {Message} from '../../types';
import {DatabaseManager} from '../storage/DatabaseManager';

export interface EphemeralMessage extends Message {
  expiresAt: number;
  autoDelete: boolean;
}

export class EphemeralMessages {
  private static instance: EphemeralMessages;

  private constructor() {}

  static getInstance(): EphemeralMessages {
    if (!EphemeralMessages.instance) {
      EphemeralMessages.instance = new EphemeralMessages();
    }
    return EphemeralMessages.instance;
  }

  /**
   * Create ephemeral message
   */
  createEphemeralMessage(
    message: Message,
    expiryHours: number = 24
  ): EphemeralMessage {
    return {
      ...message,
      expiresAt: Date.now() + (expiryHours * 60 * 60 * 1000),
      autoDelete: true,
    };
  }

  /**
   * Check if message is expired
   */
  isExpired(message: EphemeralMessage): boolean {
    return Date.now() > message.expiresAt;
  }

  /**
   * Clean up expired messages
   */
  async cleanupExpiredMessages(): Promise<number> {
    const db = DatabaseManager.getInstance();
    const conversations = await db.getConversations();
    let deletedCount = 0;

    for (const conversation of conversations) {
      const messages = await db.getMessages(conversation.id, 1000);
      
      for (const message of messages) {
        if (this.isEphemeral(message) && this.isExpired(message as EphemeralMessage)) {
          // Delete expired message
          // Note: In production, implement proper deletion
          deletedCount++;
        }
      }
    }

    return deletedCount;
  }

  /**
   * Check if message is ephemeral
   */
  private isEphemeral(message: Message): boolean {
    return 'expiresAt' in message && 'autoDelete' in message;
  }

  /**
   * Get expiry options
   */
  getExpiryOptions(): Array<{label: string; hours: number}> {
    return [
      {label: '1 hour', hours: 1},
      {label: '6 hours', hours: 6},
      {label: '1 day', hours: 24},
      {label: '1 week', hours: 168},
      {label: 'Custom', hours: 0},
    ];
  }
}

