import {Post, Comment, UserProfile} from '../../types';
import {DatabaseManager} from '../storage/DatabaseManager';
import {IdentityManager} from '../identity/IdentityManager';
import {P2PManager} from '../network/P2PManager';
import {IPFSManager} from '../storage/IPFSManager';
import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {v4 as uuidv4} from 'uuid';

export class FeedManager {
  private static instance: FeedManager;
  private followingList: Set<string> = new Set();

  private constructor() {
    this.setupHandlers();
  }

  static getInstance(): FeedManager {
    if (!FeedManager.instance) {
      FeedManager.instance = new FeedManager();
    }
    return FeedManager.instance;
  }

  /**
   * Set up P2P handlers for social feed
   */
  private setupHandlers(): void {
    const p2pManager = P2PManager.getInstance();
    
    p2pManager.onMessage('post', async (envelope) => {
      await this.handleIncomingPost(envelope);
    });

    p2pManager.onMessage('comment', async (envelope) => {
      await this.handleIncomingComment(envelope);
    });

    p2pManager.onMessage('like', async (envelope) => {
      await this.handleIncomingLike(envelope);
    });
  }

  /**
   * Create post
   */
  async createPost(
    content: string,
    type: 'text' | 'image' | 'link' = 'text',
    media?: any[],
    parentPostId?: string,
  ): Promise<Post> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const keyPair = identityManager.getKeyPair();

    if (!identity || !keyPair) {
      throw new Error('Identity not initialized');
    }

    const postId = uuidv4();
    const timestamp = Date.now();

    // Sign post content
    const postData = {
      id: postId,
      authorId: identity.userId,
      content,
      type,
      timestamp,
    };

    const messageBytes = naclUtil.decodeUTF8(JSON.stringify(postData));
    const signature = naclUtil.encodeBase64(
      identityManager.sign(messageBytes),
    );

    // Store on IPFS
    let ipfsHash: string | undefined;
    try {
      const ipfsManager = IPFSManager.getInstance();
      ipfsHash = await ipfsManager.addPost(postData);
    } catch (error) {
      console.error('Failed to store post on IPFS:', error);
    }

    const post: Post = {
      id: postId,
      authorId: identity.userId,
      content,
      type,
      timestamp,
      ipfsHash,
      signature,
      likes: 0,
      reposts: 0,
      comments: 0,
      parentPostId,
      media,
    };

    // Save to local database
    const db = DatabaseManager.getInstance();
    await db.savePost(post);

    // Broadcast via P2P
    await this.broadcastPost(post);

    return post;
  }

  /**
   * Broadcast post to network
   */
  private async broadcastPost(post: Post): Promise<void> {
    const p2pManager = P2PManager.getInstance();
    
    // Broadcast to all connected peers
    const peers = p2pManager.getConnectedPeers();
    
    for (const peer of peers) {
      try {
        await p2pManager.sendMessage(peer.peerId, {
          postId: post.id,
          authorId: post.authorId,
          content: post.content,
          type: post.type,
          timestamp: post.timestamp,
          ipfsHash: post.ipfsHash,
          signature: post.signature,
        }, 'post');
      } catch (error) {
        console.error('Failed to broadcast post:', error);
      }
    }
  }

  /**
   * Handle incoming post
   */
  private async handleIncomingPost(envelope: any): Promise<void> {
    const payload = envelope.payload;
    
    // Verify signature
    const identityManager = IdentityManager.getInstance();
    const postData = {
      id: payload.postId,
      authorId: payload.authorId,
      content: payload.content,
      type: payload.type,
      timestamp: payload.timestamp,
    };

    const messageBytes = naclUtil.decodeUTF8(JSON.stringify(postData));
    const signature = naclUtil.decodeBase64(payload.signature);

    // In production, fetch author's public key and verify
    // For now, accept the post

    const post: Post = {
      id: payload.postId,
      authorId: payload.authorId,
      content: payload.content,
      type: payload.type,
      timestamp: payload.timestamp,
      ipfsHash: payload.ipfsHash,
      signature: payload.signature,
      likes: 0,
      reposts: 0,
      comments: 0,
    };

    // Save to database
    const db = DatabaseManager.getInstance();
    await db.savePost(post);
  }

  /**
   * Get feed posts
   */
  async getFeed(limit: number = 20, offset: number = 0): Promise<Post[]> {
    const db = DatabaseManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return [];

    // Get posts from followed users
    if (this.followingList.size > 0) {
      const followingArray = Array.from(this.followingList);
      const posts: Post[] = [];
      
      for (const userId of followingArray) {
        const userPosts = await db.getPosts(limit, 0, userId);
        posts.push(...userPosts);
      }

      // Sort by timestamp
      posts.sort((a, b) => b.timestamp - a.timestamp);
      return posts.slice(offset, offset + limit);
    }

    // Otherwise, get all posts
    return await db.getPosts(limit, offset);
  }

  /**
   * Get trending posts
   */
  async getTrendingPosts(limit: number = 20): Promise<Post[]> {
    const db = DatabaseManager.getInstance();
    const allPosts = await db.getPosts(100, 0);

    // Sort by engagement (likes + reposts + comments)
    allPosts.sort((a, b) => {
      const engagementA = a.likes + a.reposts + a.comments;
      const engagementB = b.likes + b.reposts + b.comments;
      return engagementB - engagementA;
    });

    return allPosts.slice(0, limit);
  }

  /**
   * Like post
   */
  async likePost(postId: string): Promise<void> {
    const db = DatabaseManager.getInstance();
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    // Update post likes in database
    // In production, use proper SQL update
    const posts = await db.getPosts(100, 0);
    const post = posts.find(p => p.id === postId);
    
    if (post) {
      post.likes += 1;
      await db.savePost(post);

      // Broadcast like
      const p2pManager = P2PManager.getInstance();
      await p2pManager.sendMessage(post.authorId, {
        postId,
        userId: identity.userId,
        timestamp: Date.now(),
      }, 'like');
    }
  }

  /**
   * Handle incoming like
   */
  private async handleIncomingLike(envelope: any): Promise<void> {
    const payload = envelope.payload;
    const db = DatabaseManager.getInstance();
    
    const posts = await db.getPosts(100, 0);
    const post = posts.find(p => p.id === payload.postId);
    
    if (post) {
      post.likes += 1;
      await db.savePost(post);
    }
  }

  /**
   * Repost
   */
  async repost(postId: string, quote?: string): Promise<Post> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) {
      throw new Error('Identity not initialized');
    }

    // Create quote post if quote text provided
    if (quote) {
      return await this.createPost(quote, 'text', undefined, postId);
    } else {
      // Simple repost (just increment counter)
      const db = DatabaseManager.getInstance();
      const posts = await db.getPosts(100, 0);
      const post = posts.find(p => p.id === postId);
      
      if (post) {
        post.reposts += 1;
        await db.savePost(post);
      }
      
      return post!;
    }
  }

  /**
   * Add comment
   */
  async addComment(
    postId: string,
    content: string,
    parentCommentId?: string,
  ): Promise<Comment> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const keyPair = identityManager.getKeyPair();

    if (!identity || !keyPair) {
      throw new Error('Identity not initialized');
    }

    const commentId = uuidv4();
    const timestamp = Date.now();

    // Sign comment
    const commentData = {
      id: commentId,
      postId,
      authorId: identity.userId,
      content,
      timestamp,
    };

    const messageBytes = naclUtil.decodeUTF8(JSON.stringify(commentData));
    const signature = naclUtil.encodeBase64(
      identityManager.sign(messageBytes),
    );

    const comment: Comment = {
      id: commentId,
      postId,
      authorId: identity.userId,
      content,
      timestamp,
      parentCommentId,
      likes: 0,
      signature,
    };

    // Save to database
    const db = DatabaseManager.getInstance();
    // Note: Add saveComment method to DatabaseManager
    await db.savePost({
      id: commentId,
      authorId: identity.userId,
      content,
      type: 'text',
      timestamp,
      signature,
      likes: 0,
      reposts: 0,
      comments: 0,
    });

    // Update post comment count
    const posts = await db.getPosts(100, 0);
    const post = posts.find(p => p.id === postId);
    if (post) {
      post.comments += 1;
      await db.savePost(post);
    }

    // Broadcast comment
    const p2pManager = P2PManager.getInstance();
    await p2pManager.sendMessage(post?.authorId || '', {
      commentId,
      postId,
      authorId: identity.userId,
      content,
      timestamp,
      signature,
    }, 'comment');

    return comment;
  }

  /**
   * Handle incoming comment
   */
  private async handleIncomingComment(envelope: any): Promise<void> {
    // Similar to handleIncomingPost
    // Save comment to database
  }

  /**
   * Follow user
   */
  async followUser(userId: string): Promise<void> {
    this.followingList.add(userId);
    
    // Save to database
    const db = DatabaseManager.getInstance();
    // Add follow relationship to database
  }

  /**
   * Unfollow user
   */
  async unfollowUser(userId: string): Promise<void> {
    this.followingList.delete(userId);
  }

  /**
   * Get user profile
   */
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const db = DatabaseManager.getInstance();
    // Fetch from database or network
    // For now, return basic profile
    return {
      userId,
      displayName: `User_${userId.slice(0, 8)}`,
      followers: 0,
      following: 0,
      posts: 0,
    };
  }
}

