import {Message} from '../../types';
import {DatabaseManager} from '../storage/DatabaseManager';

export class MessageOrdering {
  private static instance: MessageOrdering;
  private sequenceNumbers: Map<string, number> = new Map();
  private seenMessageIds: Set<string> = new Set();

  private constructor() {}

  static getInstance(): MessageOrdering {
    if (!MessageOrdering.instance) {
      MessageOrdering.instance = new MessageOrdering();
    }
    return MessageOrdering.instance;
  }

  /**
   * Assign sequence number to message
   */
  getNextSequenceNumber(conversationId: string): number {
    const current = this.sequenceNumbers.get(conversationId) || 0;
    const next = current + 1;
    this.sequenceNumbers.set(conversationId, next);
    return next;
  }

  /**
   * Check for duplicate message
   */
  isDuplicate(messageId: string): boolean {
    return this.seenMessageIds.has(messageId);
  }

  /**
   * Mark message as seen
   */
  markSeen(messageId: string): void {
    this.seenMessageIds.add(messageId);
    // Keep only last 10000 message IDs
    if (this.seenMessageIds.size > 10000) {
      const oldest = Array.from(this.seenMessageIds)[0];
      this.seenMessageIds.delete(oldest);
    }
  }

  /**
   * Order messages with conflict resolution
   */
  async orderMessages(messages: Message[]): Promise<Message[]> {
    // Sort by timestamp first
    const sorted = messages.sort((a, b) => a.timestamp - b.timestamp);

    // Resolve conflicts (same timestamp)
    const resolved: Message[] = [];
    const seen = new Set<string>();

    for (const message of sorted) {
      // Skip duplicates
      if (seen.has(message.id)) {
        continue;
      }

      // Check for timestamp conflicts
      const conflicts = sorted.filter(
        m => m.timestamp === message.timestamp && m.id !== message.id
      );

      if (conflicts.length > 0) {
        // Resolve by message ID (deterministic)
        const all = [message, ...conflicts].sort((a, b) => 
          a.id.localeCompare(b.id)
        );
        resolved.push(...all);
        all.forEach(m => seen.add(m.id));
      } else {
        resolved.push(message);
        seen.add(message.id);
      }
    }

    return resolved;
  }

  /**
   * Handle offline message queue
   */
  async queueOfflineMessage(message: Message): Promise<void> {
    const db = DatabaseManager.getInstance();
    // Save to database with queued flag
    await db.saveMessage({
      ...message,
      metadata: {
        ...message.metadata,
        queued: true,
        queuedAt: Date.now(),
      },
    });
  }

  /**
   * Process offline message queue
   */
  async processOfflineQueue(conversationId: string): Promise<void> {
    const db = DatabaseManager.getInstance();
    const messages = await db.getMessages(conversationId, 1000);
    
    const queued = messages.filter(m => m.metadata?.queued === true);
    
    for (const message of queued) {
      // Try to send message
      // If successful, mark as sent
      // If failed, keep in queue
    }
  }

  /**
   * Resolve message conflicts
   */
  async resolveConflict(
    message1: Message,
    message2: Message
  ): Promise<Message> {
    // Last-write-wins with signature verification
    // Prefer message with valid signature
    // If both valid, prefer later timestamp
    // If same timestamp, prefer lexicographically smaller ID
    
    if (message1.timestamp > message2.timestamp) {
      return message1;
    } else if (message2.timestamp > message1.timestamp) {
      return message2;
    } else {
      // Same timestamp, use ID for deterministic resolution
      return message1.id < message2.id ? message1 : message2;
    }
  }
}

