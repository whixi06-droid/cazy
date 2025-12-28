import SQLite from 'react-native-sqlite-storage';
import {Message, Post, Conversation, DatabaseMessage, DatabasePost} from '../../types';

SQLite.DEBUG(true);
SQLite.enablePromise(true);

export class DatabaseManager {
  private static instance: DatabaseManager;
  private db: SQLite.SQLiteDatabase | null = null;

  private constructor() {}

  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  /**
   * Initialize database
   */
  async initialize(): Promise<void> {
    try {
      this.db = await SQLite.openDatabase({
        name: 'CazyApp.db',
        location: 'default',
      });

      await this.createTables();
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  /**
   * Create all tables
   */
  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Messages table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        encrypted INTEGER NOT NULL DEFAULT 0,
        metadata TEXT,
        reply_to TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // Conversations table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        name TEXT,
        avatar TEXT,
        last_activity INTEGER NOT NULL,
        encrypted INTEGER NOT NULL DEFAULT 0,
        group_key TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // Conversation participants
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS conversation_participants (
        conversation_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        role TEXT DEFAULT 'member',
        joined_at INTEGER DEFAULT (strftime('%s', 'now')),
        PRIMARY KEY (conversation_id, user_id),
        FOREIGN KEY (conversation_id) REFERENCES conversations(id)
      );
    `);

    // Posts table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        author_id TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        ipfs_hash TEXT,
        signature TEXT NOT NULL,
        likes INTEGER DEFAULT 0,
        reposts INTEGER DEFAULT 0,
        comments INTEGER DEFAULT 0,
        edited INTEGER DEFAULT 0,
        parent_post_id TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // Comments table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        content TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        parent_comment_id TEXT,
        likes INTEGER DEFAULT 0,
        signature TEXT NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (post_id) REFERENCES posts(id)
      );
    `);

    // Media table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY,
        post_id TEXT,
        message_id TEXT,
        type TEXT NOT NULL,
        url TEXT NOT NULL,
        ipfs_hash TEXT,
        thumbnail TEXT,
        size INTEGER,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // User profiles cache
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        bio TEXT,
        avatar TEXT,
        followers INTEGER DEFAULT 0,
        following INTEGER DEFAULT 0,
        posts INTEGER DEFAULT 0,
        updated_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // Reactions table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS reactions (
        id TEXT PRIMARY KEY,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `);

    // Follow relationships
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS follows (
        follower_id TEXT NOT NULL,
        following_id TEXT NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        PRIMARY KEY (follower_id, following_id)
      );
    `);

    // Indexes
    await this.db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
      CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
      CREATE INDEX IF NOT EXISTS idx_posts_timestamp ON posts(timestamp);
      CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
    `);
  }

  /**
   * Save message
   */
  async saveMessage(message: Message): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(
      `INSERT OR REPLACE INTO messages 
       (id, conversation_id, sender_id, content, type, timestamp, encrypted, metadata, reply_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        message.id,
        message.conversationId,
        message.senderId,
        message.content,
        message.type,
        message.timestamp,
        message.encrypted ? 1 : 0,
        message.metadata ? JSON.stringify(message.metadata) : null,
        message.replyTo || null,
      ],
    );
  }

  /**
   * Get messages for conversation
   */
  async getMessages(conversationId: string, limit: number = 50, offset: number = 0): Promise<Message[]> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql(
      `SELECT * FROM messages 
       WHERE conversation_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ? OFFSET ?`,
      [conversationId, limit, offset],
    );

    const messages: Message[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      const row = results.rows.item(i);
      messages.push({
        id: row.id,
        conversationId: row.conversation_id,
        senderId: row.sender_id,
        content: row.content,
        type: row.type,
        timestamp: row.timestamp,
        encrypted: row.encrypted === 1,
        metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
        replyTo: row.reply_to,
      });
    }

    return messages.reverse(); // Return in chronological order
  }

  /**
   * Save conversation
   */
  async saveConversation(conversation: Conversation): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(
      `INSERT OR REPLACE INTO conversations 
       (id, type, name, avatar, last_activity, encrypted, group_key)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        conversation.id,
        conversation.type,
        conversation.name || null,
        conversation.avatar || null,
        conversation.lastActivity,
        conversation.encrypted ? 1 : 0,
        conversation.groupKey || null,
      ],
    );

    // Save participants
    for (const participantId of conversation.participants) {
      await this.db.executeSql(
        `INSERT OR REPLACE INTO conversation_participants 
         (conversation_id, user_id) 
         VALUES (?, ?)`,
        [conversation.id, participantId],
      );
    }
  }

  /**
   * Get all conversations
   */
  async getConversations(): Promise<Conversation[]> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql(
      `SELECT * FROM conversations ORDER BY last_activity DESC`,
    );

    const conversations: Conversation[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      const row = results.rows.item(i);
      
      // Get participants
      const [participantResults] = await this.db.executeSql(
        `SELECT user_id FROM conversation_participants WHERE conversation_id = ?`,
        [row.id],
      );
      
      const participants: string[] = [];
      for (let j = 0; j < participantResults.rows.length; j++) {
        participants.push(participantResults.rows.item(j).user_id);
      }

      // Get last message
      const [messageResults] = await this.db.executeSql(
        `SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp DESC LIMIT 1`,
        [row.id],
      );

      let lastMessage: Message | undefined;
      if (messageResults.rows.length > 0) {
        const msgRow = messageResults.rows.item(0);
        lastMessage = {
          id: msgRow.id,
          conversationId: msgRow.conversation_id,
          senderId: msgRow.sender_id,
          content: msgRow.content,
          type: msgRow.type,
          timestamp: msgRow.timestamp,
          encrypted: msgRow.encrypted === 1,
        };
      }

      conversations.push({
        id: row.id,
        type: row.type,
        name: row.name,
        avatar: row.avatar,
        participants,
        lastMessage,
        lastActivity: row.last_activity,
        encrypted: row.encrypted === 1,
        groupKey: row.group_key,
      });
    }

    return conversations;
  }

  /**
   * Save post
   */
  async savePost(post: Post): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(
      `INSERT OR REPLACE INTO posts 
       (id, author_id, content, type, timestamp, ipfs_hash, signature, likes, reposts, comments, edited, parent_post_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        post.id,
        post.authorId,
        post.content,
        post.type,
        post.timestamp,
        post.ipfsHash || null,
        post.signature,
        post.likes,
        post.reposts,
        post.comments,
        post.edited ? 1 : 0,
        post.parentPostId || null,
      ],
    );
  }

  /**
   * Get posts
   */
  async getPosts(limit: number = 20, offset: number = 0, authorId?: string): Promise<Post[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = `SELECT * FROM posts`;
    const params: any[] = [];

    if (authorId) {
      query += ` WHERE author_id = ?`;
      params.push(authorId);
    }

    query += ` ORDER BY timestamp DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [results] = await this.db.executeSql(query, params);

    const posts: Post[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      const row = results.rows.item(i);
      posts.push({
        id: row.id,
        authorId: row.author_id,
        content: row.content,
        type: row.type,
        timestamp: row.timestamp,
        ipfsHash: row.ipfs_hash,
        signature: row.signature,
        likes: row.likes,
        reposts: row.reposts,
        comments: row.comments,
        edited: row.edited === 1,
        parentPostId: row.parent_post_id,
      });
    }

    return posts;
  }

  /**
   * Close database
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

