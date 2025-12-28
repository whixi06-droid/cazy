import {createLibp2p} from 'libp2p';
import {webSockets} from '@libp2p/websockets';
import {noise} from '@libp2p/noise';
import {mplex} from '@libp2p/mplex';
import {kadDHT} from '@libp2p/kad-dht';
import {peerIdFromString} from '@libp2p/peer-id';
import {MessageEnvelope, PeerInfo} from '../../types';
import {IdentityManager} from '../identity/IdentityManager';
import * as nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';

export class P2PManager {
  private static instance: P2PManager;
  private node: any = null;
  private isConnected: boolean = false;
  private messageHandlers: Map<string, (message: MessageEnvelope) => void> = new Map();
  private connectedPeers: Map<string, PeerInfo> = new Map();

  private constructor() {}

  static getInstance(): P2PManager {
    if (!P2PManager.instance) {
      P2PManager.instance = new P2PManager();
    }
    return P2PManager.instance;
  }

  /**
   * Initialize libp2p node
   */
  async initialize(): Promise<void> {
    try {
      const identityManager = IdentityManager.getInstance();
      const identity = identityManager.getIdentity();
      
      if (!identity) {
        throw new Error('Identity not initialized');
      }

      // Create libp2p node
      this.node = await createLibp2p({
        addresses: {
          listen: ['/ip4/0.0.0.0/tcp/0/ws'],
        },
        transports: [webSockets()],
        connectionEncryption: [noise()],
        streamMuxers: [mplex()],
        peerDiscovery: [
          kadDHT({
            clientMode: false,
          }),
        ],
      });

      // Set up event handlers
      this.node.addEventListener('peer:discovery', (evt: any) => {
        const peer = evt.detail;
        console.log('Peer discovered:', peer.id.toString());
      });

      this.node.addEventListener('peer:connect', (evt: any) => {
        const peer = evt.detail;
        console.log('Peer connected:', peer.id.toString());
        this.handlePeerConnect(peer);
      });

      this.node.addEventListener('peer:disconnect', (evt: any) => {
        const peer = evt.detail;
        console.log('Peer disconnected:', peer.id.toString());
        this.handlePeerDisconnect(peer);
      });

      // Start node
      await this.node.start();
      this.isConnected = true;

      console.log('P2P Node started:', this.node.peerId.toString());
    } catch (error) {
      console.error('P2P initialization error:', error);
      throw error;
    }
  }

  /**
   * Connect to peer
   */
  async connectToPeer(multiaddr: string): Promise<void> {
    if (!this.node) {
      throw new Error('P2P node not initialized');
    }

    try {
      await this.node.dial(multiaddr);
    } catch (error) {
      console.error('Failed to connect to peer:', error);
      throw error;
    }
  }

  /**
   * Send message to peer
   */
  async sendMessage(toPeerId: string, message: any, type: 'message' | 'ack' | 'sync' | 'key_exchange' | 'call_offer' | 'call_answer' | 'call_ice_candidate' | 'call_end' | 'call_reject' = 'message'): Promise<void> {
    if (!this.node) {
      throw new Error('P2P node not initialized');
    }

    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const keyPair = identityManager.getKeyPair();

    if (!identity || !keyPair) {
      throw new Error('Identity not available');
    }

    // Create message envelope
    const envelope: MessageEnvelope = {
      id: this.generateMessageId(),
      type,
      from: identity.userId,
      to: toPeerId,
      payload: message,
      timestamp: Date.now(),
      signature: '',
    };

    // Sign message
    const messageBytes = naclUtil.decodeUTF8(JSON.stringify(envelope.payload));
    envelope.signature = naclUtil.encodeBase64(
      identityManager.sign(messageBytes),
    );

    // Send via libp2p
    try {
      const stream = await this.node.dialProtocol(toPeerId, '/cazy/1.0.0');
      await stream.write(JSON.stringify(envelope));
      await stream.close();
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  /**
   * Register message handler
   */
  onMessage(
    type: 'message' | 'ack' | 'sync' | 'key_exchange' | 'call_offer' | 'call_answer' | 'call_ice_candidate' | 'call_end' | 'call_reject',
    handler: (message: MessageEnvelope) => void
  ): void {
    this.messageHandlers.set(type, handler);
  }

  /**
   * Handle peer connection
   */
  private handlePeerConnect(peer: any): void {
    const peerInfo: PeerInfo = {
      peerId: peer.id.toString(),
      publicKey: new Uint8Array(), // Extract from peer if available
      addresses: peer.addresses.map((addr: any) => addr.toString()),
      lastSeen: Date.now(),
    };

    this.connectedPeers.set(peer.id.toString(), peerInfo);

    // Set up message stream
    this.setupMessageStream(peer);
  }

  /**
   * Handle peer disconnection
   */
  private handlePeerDisconnect(peer: any): void {
    this.connectedPeers.delete(peer.id.toString());
  }

  /**
   * Set up message stream with peer
   */
  private async setupMessageStream(peer: any): Promise<void> {
    if (!this.node) return;

    try {
      this.node.handle('/cazy/1.0.0', async ({stream}: any) => {
        for await (const chunk of stream.source) {
          try {
            const data = JSON.parse(chunk.toString());
            const envelope: MessageEnvelope = data;

            // Verify signature
            const identityManager = IdentityManager.getInstance();
            const messageBytes = naclUtil.decodeUTF8(JSON.stringify(envelope.payload));
            const signature = naclUtil.decodeBase64(envelope.signature);

            // Get handler for message type
            const handler = this.messageHandlers.get(envelope.type);
            if (handler) {
              handler(envelope);
            }
          } catch (error) {
            console.error('Error processing message:', error);
          }
        }
      });
    } catch (error) {
      console.error('Error setting up message stream:', error);
    }
  }

  /**
   * Get connected peers
   */
  getConnectedPeers(): PeerInfo[] {
    return Array.from(this.connectedPeers.values());
  }

  /**
   * Get peer ID
   */
  getPeerId(): string | null {
    return this.node ? this.node.peerId.toString() : null;
  }

  /**
   * Generate message ID
   */
  private generateMessageId(): string {
    return naclUtil.encodeBase64(nacl.randomBytes(16));
  }

  /**
   * Stop P2P node
   */
  async stop(): Promise<void> {
    if (this.node) {
      await this.node.stop();
      this.isConnected = false;
    }
  }
}

