import {Message, Conversation, Reaction, ReadReceipt} from '../../types';
import {DatabaseManager} from '../storage/DatabaseManager';
import {EncryptionManager} from '../crypto/EncryptionManager';
import {IdentityManager} from '../identity/IdentityManager';
import {P2PManager} from '../network/P2PManager';
import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {v4 as uuidv4} from 'uuid';

export class ChatManager {
  private static instance: ChatManager;
  private typingIndicators: Map<string, Set<string>> = new Map();
  private messageQueue: Message[] = [];

  private constructor() {
    this.setupMessageHandlers();
  }

  static getInstance(): ChatManager {
    if (!ChatManager.instance) {
      ChatManager.instance = new ChatManager();
    }
    return ChatManager.instance;
  }

  /**
   * Set up P2P message handlers
   */
  private setupMessageHandlers(): void {
    const p2pManager = P2PManager.getInstance();
    
    p2pManager.onMessage('message', async (envelope) => {
      await this.handleIncomingMessage(envelope);
    });

    p2pManager.onMessage('typing', (envelope) => {
      this.handleTypingIndicator(envelope);
    });

    p2pManager.onMessage('read_receipt', (envelope) => {
      this.handleReadReceipt(envelope);
    });
  }

  /**
   * Create direct conversation
   */
  async createDirectConversation(otherUserId: string): Promise<Conversation> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    
    if (!identity) {
      throw new Error('Identity not initialized');
    }

    const conversationId = this.generateConversationId(identity.userId, otherUserId);
    
    const conversation: Conversation = {
      id: conversationId,
      type: 'direct',
      participants: [identity.userId, otherUserId],
      lastActivity: Date.now(),
      encrypted: true,
    };

    const db = DatabaseManager.getInstance();
    await db.saveConversation(conversation);

    return conversation;
  }

  /**
   * Create group conversation
   */
  async createGroupConversation(
    name: string,
    participantIds: string[],
  ): Promise<Conversation> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    
    if (!identity) {
      throw new Error('Identity not initialized');
    }

    const encryptionManager = EncryptionManager.getInstance();
    const groupKey = encryptionManager.generateGroupKey();

    const conversationId = uuidv4();
    
    const conversation: Conversation = {
      id: conversationId,
      type: 'group',
      name,
      participants: [identity.userId, ...participantIds],
      lastActivity: Date.now(),
      encrypted: true,
      groupKey: naclUtil.encodeBase64(groupKey),
    };

    const db = DatabaseManager.getInstance();
    await db.saveConversation(conversation);

    return conversation;
  }

  /**
   * Create channel
   */
  async createChannel(name: string, description?: string): Promise<Conversation> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    
    if (!identity) {
      throw new Error('Identity not initialized');
    }

    const conversationId = uuidv4();
    
    const conversation: Conversation = {
      id: conversationId,
      type: 'channel',
      name,
      participants: [identity.userId], // Channel owner
      lastActivity: Date.now(),
      encrypted: false, // Channels are public
    };

    const db = DatabaseManager.getInstance();
    await db.saveConversation(conversation);

    return conversation;
  }

  /**
   * Send message
   */
  async sendMessage(
    conversationId: string,
    content: string,
    type: 'text' | 'image' | 'file' = 'text',
    replyTo?: string,
  ): Promise<Message> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const keyPair = identityManager.getKeyPair();
    
    if (!identity || !keyPair) {
      throw new Error('Identity not initialized');
    }

    const db = DatabaseManager.getInstance();
    const conversations = await db.getConversations();
    const conversation = conversations.find(c => c.id === conversationId);

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    let encryptedContent = content;
    const encryptionManager = EncryptionManager.getInstance();

    // Encrypt message based on conversation type
    if (conversation.type === 'direct') {
      // Get recipient (the other participant)
      const recipientId = conversation.participants.find(p => p !== identity.userId);
      if (recipientId) {
        // In production, fetch recipient's public key from network
        // For now, assume we have it stored
        const encrypted = await encryptionManager.encryptMessage(
          content,
          new Uint8Array(), // Recipient public key
          keyPair.privateKey,
        );
        encryptedContent = JSON.stringify(encrypted);
      }
    } else if (conversation.type === 'group' && conversation.groupKey) {
      const groupKey = naclUtil.decodeBase64(conversation.groupKey);
      const encrypted = encryptionManager.encryptWithGroupKey(content, groupKey);
      encryptedContent = JSON.stringify(encrypted);
    }

    const message: Message = {
      id: uuidv4(),
      conversationId,
      senderId: identity.userId,
      content: encryptedContent,
      type,
      timestamp: Date.now(),
      encrypted: conversation.encrypted,
      replyTo,
    };

    // Save to database
    await db.saveMessage(message);

    // Update conversation last activity
    conversation.lastActivity = Date.now();
    conversation.lastMessage = message;
    await db.saveConversation(conversation);

    // Send via P2P
    await this.sendMessageViaP2P(message, conversation);

    return message;
  }

  /**
   * Send message via P2P network
   */
  private async sendMessageViaP2P(message: Message, conversation: Conversation): Promise<void> {
    const p2pManager = P2PManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    // Send to all participants (except self)
    for (const participantId of conversation.participants) {
      if (participantId !== identity.userId) {
        try {
          await p2pManager.sendMessage(participantId, {
            messageId: message.id,
            conversationId: message.conversationId,
            content: message.content,
            type: message.type,
            timestamp: message.timestamp,
          }, 'message');
        } catch (error) {
          console.error('Failed to send message to peer:', error);
          // Queue for retry
          this.messageQueue.push(message);
        }
      }
    }
  }

  /**
   * Handle incoming message
   */
  private async handleIncomingMessage(envelope: any): Promise<void> {
    const db = DatabaseManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    const payload = envelope.payload;
    
    // Decrypt if needed
    let content = payload.content;
    const conversations = await db.getConversations();
    const conversation = conversations.find(c => c.id === payload.conversationId);

    if (conversation && conversation.encrypted) {
      const encryptionManager = EncryptionManager.getInstance();
      
      if (conversation.type === 'direct') {
        // Decrypt direct message
        const encryptedData = JSON.parse(content);
        const keyPair = identityManager.getKeyPair();
        if (keyPair) {
          // In production, get sender's public key
          content = await encryptionManager.decryptMessage(
            encryptedData,
            new Uint8Array(), // Sender public key
            keyPair.privateKey,
          );
        }
      } else if (conversation.type === 'group' && conversation.groupKey) {
        const groupKey = naclUtil.decodeBase64(conversation.groupKey);
        const encryptedData = JSON.parse(content);
        content = encryptionManager.decryptWithGroupKey(encryptedData, groupKey);
      }
    }

    const message: Message = {
      id: payload.messageId,
      conversationId: payload.conversationId,
      senderId: envelope.from,
      content,
      type: payload.type,
      timestamp: payload.timestamp,
      encrypted: conversation?.encrypted || false,
    };

    await db.saveMessage(message);

    // Update conversation
    if (conversation) {
      conversation.lastMessage = message;
      conversation.lastActivity = Date.now();
      await db.saveConversation(conversation);
    }
  }

  /**
   * Get messages for conversation
   */
  async getMessages(conversationId: string, limit: number = 50): Promise<Message[]> {
    const db = DatabaseManager.getInstance();
    return await db.getMessages(conversationId, limit);
  }

  /**
   * Get all conversations
   */
  async getConversations(): Promise<Conversation[]> {
    const db = DatabaseManager.getInstance();
    return await db.getConversations();
  }

  /**
   * Delete message
   */
  async deleteMessage(messageId: string, deleteForEveryone: boolean = false): Promise<void> {
    const db = DatabaseManager.getInstance();
    
    if (deleteForEveryone) {
      // Send delete request via P2P
      const p2pManager = P2PManager.getInstance();
      // Implementation for broadcast delete
    }
    
    // Always delete locally
    // Note: In production, mark as deleted in database instead of hard delete
  }

  /**
   * Send typing indicator
   */
  async sendTypingIndicator(conversationId: string, isTyping: boolean): Promise<void> {
    const p2pManager = P2PManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    const db = DatabaseManager.getInstance();
    const conversations = await db.getConversations();
    const conversation = conversations.find(c => c.id === conversationId);

    if (!conversation) return;

    for (const participantId of conversation.participants) {
      if (participantId !== identity.userId) {
        try {
          await p2pManager.sendMessage(participantId, {
            conversationId,
            isTyping,
          }, 'typing');
        } catch (error) {
          console.error('Failed to send typing indicator:', error);
        }
      }
    }
  }

  /**
   * Handle typing indicator
   */
  private handleTypingIndicator(envelope: any): void {
    const conversationId = envelope.payload.conversationId;
    const userId = envelope.from;
    const isTyping = envelope.payload.isTyping;

    if (!this.typingIndicators.has(conversationId)) {
      this.typingIndicators.set(conversationId, new Set());
    }

    const indicators = this.typingIndicators.get(conversationId)!;
    if (isTyping) {
      indicators.add(userId);
    } else {
      indicators.delete(userId);
    }
  }

  /**
   * Send read receipt
   */
  async sendReadReceipt(messageId: string, conversationId: string): Promise<void> {
    const p2pManager = P2PManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    const db = DatabaseManager.getInstance();
    const conversations = await db.getConversations();
    const conversation = conversations.find(c => c.id === conversationId);

    if (!conversation) return;

    const senderId = conversation.participants.find(p => p !== identity.userId);
    if (senderId) {
      try {
        await p2pManager.sendMessage(senderId, {
          messageId,
          conversationId,
          timestamp: Date.now(),
        }, 'read_receipt');
      } catch (error) {
        console.error('Failed to send read receipt:', error);
      }
    }
  }

  /**
   * Handle read receipt
   */
  private handleReadReceipt(envelope: any): void {
    // Update message read status in database
    // Implementation depends on database schema
  }

  /**
   * Generate conversation ID for direct chat
   */
  private generateConversationId(userId1: string, userId2: string): string {
    const sorted = [userId1, userId2].sort();
    return `direct_${sorted[0]}_${sorted[1]}`;
  }
}

