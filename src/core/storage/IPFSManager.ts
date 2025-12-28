import {create} from 'ipfs-core';
import {Post} from '../../types';

export class IPFSManager {
  private static instance: IPFSManager;
  private node: any = null;
  private isInitialized: boolean = false;

  private constructor() {}

  static getInstance(): IPFSManager {
    if (!IPFSManager.instance) {
      IPFSManager.instance = new IPFSManager();
    }
    return IPFSManager.instance;
  }

  /**
   * Initialize IPFS node
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.node = await create({
        repo: 'cazy-ipfs',
        config: {
          Addresses: {
            Swarm: [
              '/dns4/wrtc-star1.par.dwebops.pub/tcp/443/wss/p2p-webrtc-star',
              '/dns4/wrtc-star2.sjc.dwebops.pub/tcp/443/wss/p2p-webrtc-star',
            ],
          },
        },
      });

      this.isInitialized = true;
      console.log('IPFS node initialized');
    } catch (error) {
      console.error('IPFS initialization error:', error);
      throw error;
    }
  }

  /**
   * Add post to IPFS
   */
  async addPost(post: any): Promise<string> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      const data = JSON.stringify(post);
      const result = await this.node.add(data);
      return result.cid.toString();
    } catch (error) {
      console.error('Failed to add post to IPFS:', error);
      throw error;
    }
  }

  /**
   * Get post from IPFS
   */
  async getPost(cid: string): Promise<any> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      const chunks = [];
      for await (const chunk of this.node.cat(cid)) {
        chunks.push(chunk);
      }
      
      const data = Buffer.concat(chunks).toString();
      return JSON.parse(data);
    } catch (error) {
      console.error('Failed to get post from IPFS:', error);
      throw error;
    }
  }

  /**
   * Add file to IPFS
   */
  async addFile(fileData: Uint8Array): Promise<string> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      const result = await this.node.add(fileData);
      return result.cid.toString();
    } catch (error) {
      console.error('Failed to add file to IPFS:', error);
      throw error;
    }
  }

  /**
   * Get file from IPFS
   */
  async getFile(cid: string): Promise<Uint8Array> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      const chunks = [];
      for await (const chunk of this.node.cat(cid)) {
        chunks.push(chunk);
      }
      
      return new Uint8Array(Buffer.concat(chunks));
    } catch (error) {
      console.error('Failed to get file from IPFS:', error);
      throw error;
    }
  }

  /**
   * Pin content
   */
  async pin(cid: string): Promise<void> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      await this.node.pin.add(cid);
    } catch (error) {
      console.error('Failed to pin content:', error);
      throw error;
    }
  }

  /**
   * Unpin content
   */
  async unpin(cid: string): Promise<void> {
    if (!this.node) {
      await this.initialize();
    }

    try {
      await this.node.pin.rm(cid);
    } catch (error) {
      console.error('Failed to unpin content:', error);
      throw error;
    }
  }

  /**
   * Stop IPFS node
   */
  async stop(): Promise<void> {
    if (this.node) {
      await this.node.stop();
      this.isInitialized = false;
    }
  }
}

