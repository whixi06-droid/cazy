// Core Types
export interface KeyPair {
  publicKey: Uint8Array;
  privateKey: Uint8Array;
  seed: string;
}

export interface UserIdentity {
  userId: string; // Derived from public key
  publicKey: Uint8Array;
  displayName?: string;
  avatar?: string;
  createdAt: number;
}

export interface EncryptedData {
  ciphertext: string;
  nonce: string;
  version: number;
}

// Chat Types
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  timestamp: number;
  encrypted: boolean;
  metadata?: Record<string, any>;
  replyTo?: string;
  reactions?: Reaction[];
  readReceipts?: ReadReceipt[];
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group' | 'channel';
  participants: string[];
  name?: string;
  avatar?: string;
  lastMessage?: Message;
  lastActivity: number;
  encrypted: boolean;
  groupKey?: string;
}

export interface Reaction {
  emoji: string;
  userId: string;
  timestamp: number;
}

export interface ReadReceipt {
  userId: string;
  messageId: string;
  timestamp: number;
}

// Social Feed Types
export interface Post {
  id: string;
  authorId: string;
  content: string;
  type: 'text' | 'image' | 'link';
  media?: MediaItem[];
  timestamp: number;
  ipfsHash?: string;
  signature: string;
  likes: number;
  reposts: number;
  comments: number;
  edited?: boolean;
  parentPostId?: string; // For quote posts
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  timestamp: number;
  parentCommentId?: string; // For nested comments
  likes: number;
  signature: string;
}

export interface MediaItem {
  type: 'image' | 'video' | 'file';
  url: string;
  ipfsHash?: string;
  thumbnail?: string;
  size?: number;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  bio?: string;
  avatar?: string;
  followers: number;
  following: number;
  posts: number;
  isFollowing?: boolean;
  isBlocked?: boolean;
}

// Network Types
export interface PeerInfo {
  peerId: string;
  publicKey: Uint8Array;
  addresses: string[];
  lastSeen: number;
}

export interface MessageEnvelope {
  id: string;
  type: 'message' | 'ack' | 'sync' | 'key_exchange' | 'call_offer' | 'call_answer' | 'call_ice_candidate' | 'call_end' | 'call_reject';
  from: string;
  to: string;
  payload: any;
  timestamp: number;
  signature: string;
}

// Storage Types
export interface DatabaseMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  type: string;
  timestamp: number;
  encrypted: number;
  metadata?: string;
}

export interface DatabasePost {
  id: string;
  author_id: string;
  content: string;
  type: string;
  timestamp: number;
  ipfs_hash?: string;
  signature: string;
  likes: number;
  reposts: number;
  comments: number;
}

