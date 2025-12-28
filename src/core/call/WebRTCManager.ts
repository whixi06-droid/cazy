import {P2PManager} from '../network/P2PManager';
import {IdentityManager} from '../identity/IdentityManager';

export type CallType = 'audio' | 'video';
export type CallState = 'idle' | 'calling' | 'ringing' | 'connected' | 'ended' | 'rejected' | 'missed';

export interface CallInfo {
  id: string;
  callerId: string;
  calleeId: string;
  type: CallType;
  state: CallState;
  startTime?: number;
  endTime?: number;
  duration?: number;
}

export class WebRTCManager {
  private static instance: WebRTCManager;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private peerConnection: RTCPeerConnection | null = null;
  private currentCall: CallInfo | null = null;
  private callHandlers: Map<string, (call: CallInfo) => void> = new Map();
  private iceServers = [
    {urls: 'stun:stun.l.google.com:19302'},
    {urls: 'stun:stun1.l.google.com:19302'},
  ];

  private constructor() {
    this.setupP2PHandlers();
  }

  static getInstance(): WebRTCManager {
    if (!WebRTCManager.instance) {
      WebRTCManager.instance = new WebRTCManager();
    }
    return WebRTCManager.instance;
  }

  /**
   * Setup P2P message handlers for call signaling
   */
  private setupP2PHandlers(): void {
    const p2pManager = P2PManager.getInstance();
    
    p2pManager.onMessage('call_offer', async (envelope) => {
      await this.handleCallOffer(envelope);
    });

    p2pManager.onMessage('call_answer', async (envelope) => {
      await this.handleCallAnswer(envelope);
    });

    p2pManager.onMessage('call_ice_candidate', async (envelope) => {
      await this.handleIceCandidate(envelope);
    });

    p2pManager.onMessage('call_end', async (envelope) => {
      await this.handleCallEnd(envelope);
    });

    p2pManager.onMessage('call_reject', async (envelope) => {
      await this.handleCallReject(envelope);
    });
  }

  /**
   * Initiate a call
   */
  async initiateCall(calleeId: string, type: CallType): Promise<CallInfo> {
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) {
      throw new Error('Identity not initialized');
    }

    const callId = this.generateCallId();
    const call: CallInfo = {
      id: callId,
      callerId: identity.userId,
      calleeId,
      type,
      state: 'calling',
      startTime: Date.now(),
    };

    this.currentCall = call;

    // Get user media
    await this.getUserMedia(type);

    // Create peer connection
    this.createPeerConnection();

    // Create offer
    const offer = await this.peerConnection!.createOffer();
    await this.peerConnection!.setLocalDescription(offer);

    // Send offer via P2P
    const p2pManager = P2PManager.getInstance();
    await p2pManager.sendMessage(calleeId, {
      callId,
      type,
      offer: {
        type: offer.type,
        sdp: offer.sdp,
      },
    }, 'call_offer');

    this.notifyCallStateChange(call);
    return call;
  }

  /**
   * Handle incoming call offer
   */
  private async handleCallOffer(envelope: any): Promise<void> {
    const payload = envelope.payload;
    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();

    if (!identity) return;

    const call: CallInfo = {
      id: payload.callId,
      callerId: envelope.from,
      calleeId: identity.userId,
      type: payload.type,
      state: 'ringing',
    };

    this.currentCall = call;

    // Get user media
    await this.getUserMedia(payload.type);

    // Create peer connection
    this.createPeerConnection();

    // Set remote description
    if (payload.offer && payload.offer.type && payload.offer.sdp) {
      await this.peerConnection!.setRemoteDescription({
        type: payload.offer.type as RTCSdpType,
        sdp: payload.offer.sdp,
      });
    } else {
      throw new Error('Invalid offer format');
    }

    // Create answer
    const answer = await this.peerConnection!.createAnswer();
    await this.peerConnection!.setLocalDescription(answer);

    // Send answer via P2P
    const p2pManager = P2PManager.getInstance();
    await p2pManager.sendMessage(envelope.from, {
      callId: payload.callId,
      answer: {
        type: answer.type,
        sdp: answer.sdp,
      },
    }, 'call_answer');

    this.notifyCallStateChange(call);
  }

  /**
   * Handle call answer
   */
  private async handleCallAnswer(envelope: any): Promise<void> {
    if (!this.peerConnection || !this.currentCall) return;

    const payload = envelope.payload;

    if (payload.answer && payload.answer.type && payload.answer.sdp) {
      await this.peerConnection.setRemoteDescription({
        type: payload.answer.type as RTCSdpType,
        sdp: payload.answer.sdp,
      });
    } else {
      throw new Error('Invalid answer format');
    }

    if (this.currentCall) {
      this.currentCall.state = 'connected';
      this.notifyCallStateChange(this.currentCall);
    }
  }

  /**
   * Handle ICE candidate
   */
  private async handleIceCandidate(envelope: any): Promise<void> {
    if (!this.peerConnection) return;

    const payload = envelope.payload;
    if (payload.candidate && payload.candidate.candidate) {
      await this.peerConnection.addIceCandidate({
        candidate: payload.candidate.candidate,
        sdpMLineIndex: payload.candidate.sdpMLineIndex ?? null,
        sdpMid: payload.candidate.sdpMid ?? null,
      });
    }
  }

  /**
   * Accept incoming call
   */
  async acceptCall(): Promise<void> {
    if (!this.currentCall || this.currentCall.state !== 'ringing') {
      throw new Error('No incoming call to accept');
    }

    this.currentCall.state = 'connected';
    this.currentCall.startTime = Date.now();
    this.notifyCallStateChange(this.currentCall);
  }

  /**
   * Reject call
   */
  async rejectCall(): Promise<void> {
    if (!this.currentCall) return;

    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    if (!identity) return;

    const p2pManager = P2PManager.getInstance();
    const targetId = 
      this.currentCall.callerId === identity.userId
        ? this.currentCall.calleeId
        : this.currentCall.callerId;

    await p2pManager.sendMessage(targetId, {
      callId: this.currentCall.id,
    }, 'call_reject');

    this.currentCall.state = 'rejected';
    this.cleanup();
    this.notifyCallStateChange(this.currentCall);
    this.currentCall = null;
  }

  /**
   * End call
   */
  async endCall(): Promise<void> {
    if (!this.currentCall) return;

    const identityManager = IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    if (!identity) {
      this.cleanup();
      this.currentCall = null;
      return;
    }

    const p2pManager = P2PManager.getInstance();
    const targetId = 
      this.currentCall.callerId === identity.userId
        ? this.currentCall.calleeId
        : this.currentCall.callerId;

    try {
      await p2pManager.sendMessage(targetId, {
        callId: this.currentCall.id,
      }, 'call_end');
    } catch (error) {
      console.error('Error sending call_end:', error);
    }

    this.currentCall.state = 'ended';
    this.currentCall.endTime = Date.now();
    if (this.currentCall.startTime) {
      this.currentCall.duration = 
        this.currentCall.endTime - this.currentCall.startTime;
    }

    this.cleanup();
    this.notifyCallStateChange(this.currentCall);
    this.currentCall = null;
  }

  /**
   * Handle call end
   */
  private async handleCallEnd(envelope: any): Promise<void> {
    if (!this.currentCall) return;

    this.currentCall.state = 'ended';
    this.currentCall.endTime = Date.now();
    if (this.currentCall.startTime) {
      this.currentCall.duration = 
        this.currentCall.endTime - this.currentCall.startTime;
    }

    this.cleanup();
    this.notifyCallStateChange(this.currentCall);
    this.currentCall = null;
  }

  /**
   * Handle call reject
   */
  private async handleCallReject(envelope: any): Promise<void> {
    if (!this.currentCall) return;

    this.currentCall.state = 'rejected';
    this.cleanup();
    this.notifyCallStateChange(this.currentCall);
    this.currentCall = null;
  }

  /**
   * Get user media (audio/video)
   */
  private async getUserMedia(type: CallType): Promise<void> {
    const constraints: MediaStreamConstraints = {
      audio: true,
      video: type === 'video',
    };

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Add tracks to peer connection
      if (this.peerConnection) {
        this.localStream.getTracks().forEach((track) => {
          this.peerConnection!.addTrack(track, this.localStream!);
        });
      }
    } catch (error) {
      console.error('Error getting user media:', error);
      throw new Error('Failed to access camera/microphone');
    }
  }

  /**
   * Create RTCPeerConnection
   */
  private createPeerConnection(): void {
    this.peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers,
    });

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.currentCall && this.peerConnection) {
        const p2pManager = P2PManager.getInstance();
        const identityManager = IdentityManager.getInstance();
        const identity = identityManager.getIdentity();
        
        if (!identity) return;
        
        const targetId = 
          this.currentCall.callerId === identity.userId
            ? this.currentCall.calleeId
            : this.currentCall.callerId;

        p2pManager.sendMessage(targetId, {
          callId: this.currentCall.id,
          candidate: {
            candidate: event.candidate.candidate,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
            sdpMid: event.candidate.sdpMid,
          },
        }, 'call_ice_candidate').catch((error) => {
          console.error('Error sending ICE candidate:', error);
        });
      }
    };

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      this.remoteStream = event.streams[0];
      this.notifyStreamChange();
    };

    // Handle connection state
    this.peerConnection.onconnectionstatechange = () => {
      if (this.peerConnection?.connectionState === 'disconnected' ||
          this.peerConnection?.connectionState === 'failed') {
        if (this.currentCall) {
          this.endCall();
        }
      }
    };
  }

  /**
   * Cleanup resources
   */
  private cleanup(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }

    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    this.remoteStream = null;
  }

  /**
   * Get local stream
   */
  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  /**
   * Get remote stream
   */
  getRemoteStream(): MediaStream | null {
    return this.remoteStream;
  }

  /**
   * Get current call
   */
  getCurrentCall(): CallInfo | null {
    return this.currentCall;
  }

  /**
   * Register call state change handler
   */
  onCallStateChange(handler: (call: CallInfo) => void): () => void {
    const id = Math.random().toString();
    this.callHandlers.set(id, handler);
    return () => this.callHandlers.delete(id);
  }

  /**
   * Notify call state change
   */
  private notifyCallStateChange(call: CallInfo): void {
    this.callHandlers.forEach((handler) => handler(call));
  }

  /**
   * Notify stream change
   */
  private notifyStreamChange(): void {
    // Notify UI to update video elements
    this.callHandlers.forEach((handler) => {
      if (this.currentCall) {
        handler(this.currentCall);
      }
    });
  }

  /**
   * Toggle video (mute/unmute)
   */
  toggleVideo(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach((track) => {
        track.enabled = enabled;
      });
    }
  }

  /**
   * Toggle audio (mute/unmute)
   */
  toggleAudio(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = enabled;
      });
    }
  }

  /**
   * Switch camera (front/back)
   */
  async switchCamera(): Promise<void> {
    if (!this.localStream || !this.peerConnection) return;

    const videoTrack = this.localStream.getVideoTracks()[0];
    if (!videoTrack) return;

    const settings = videoTrack.getSettings();
    const facingMode = settings.facingMode === 'user' ? 'environment' : 'user';

    // Stop old track
    videoTrack.stop();

    // Check if mediaDevices is available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('MediaDevices API not available');
    }

    // Get new stream
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: {facingMode},
      audio: false,
    });

    const newVideoTrack = newStream.getVideoTracks()[0];
    
    // Replace in local stream
    this.localStream.removeTrack(videoTrack);
    this.localStream.addTrack(newVideoTrack);

    // Replace in peer connection
    const sender = this.peerConnection.getSenders().find(
      s => s.track && s.track.kind === 'video'
    );
    if (sender) {
      await sender.replaceTrack(newVideoTrack);
    }

    // Stop other tracks from new stream
    newStream.getTracks().filter(t => t !== newVideoTrack).forEach((track) => track.stop());
  }

  /**
   * Generate call ID
   */
  private generateCallId(): string {
    return `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

