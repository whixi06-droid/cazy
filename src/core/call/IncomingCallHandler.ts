import {WebRTCManager, CallInfo} from './WebRTCManager';
import {NotificationManager} from '../notifications/NotificationManager';
import {DatabaseManager} from '../storage/DatabaseManager';
import {CallHistory} from './CallHistory';

export class IncomingCallHandler {
  private static instance: IncomingCallHandler;
  private activeCall: CallInfo | null = null;

  private constructor() {
    this.setupCallHandlers();
  }

  static getInstance(): IncomingCallHandler {
    if (!IncomingCallHandler.instance) {
      IncomingCallHandler.instance = new IncomingCallHandler();
    }
    return IncomingCallHandler.instance;
  }

  /**
   * Setup call state change handlers
   */
  private setupCallHandlers(): void {
    const webrtcManager = WebRTCManager.getInstance();
    
    webrtcManager.onCallStateChange((call) => {
      this.handleCallStateChange(call);
    });
  }

  /**
   * Handle call state changes
   */
  private async handleCallStateChange(call: CallInfo): Promise<void> {
    this.activeCall = call;

    switch (call.state) {
      case 'ringing':
        await this.handleIncomingCall(call);
        break;
      case 'connected':
        await this.handleCallConnected(call);
        break;
      case 'ended':
      case 'rejected':
      case 'missed':
        await this.handleCallEnded(call);
        break;
    }
  }

  /**
   * Handle incoming call
   */
  private async handleIncomingCall(call: CallInfo): Promise<void> {
    // Show notification
    const notificationManager = NotificationManager.getInstance();
    notificationManager.showMessageNotification(
      {
        id: call.id,
        conversationId: '',
        senderId: call.callerId,
        content: `${call.type === 'video' ? 'Video' : 'Voice'} call`,
        type: 'system',
        timestamp: Date.now(),
        encrypted: false,
      },
      `User_${call.callerId.slice(0, 8)}`
    );

    // Save to call history as missed if not answered
    setTimeout(async () => {
      if (this.activeCall?.id === call.id && this.activeCall.state === 'ringing') {
        this.activeCall.state = 'missed';
        const callHistory = CallHistory.getInstance();
        await callHistory.saveCall(this.activeCall);
      }
    }, 30000); // Mark as missed after 30 seconds
  }

  /**
   * Handle call connected
   */
  private async handleCallConnected(call: CallInfo): Promise<void> {
    // Call connected, no action needed
  }

  /**
   * Handle call ended
   */
  private async handleCallEnded(call: CallInfo): Promise<void> {
    // Save to call history
    const callHistory = CallHistory.getInstance();
    await callHistory.saveCall(call);

    this.activeCall = null;
  }

  /**
   * Get active call
   */
  getActiveCall(): CallInfo | null {
    return this.activeCall;
  }
}






