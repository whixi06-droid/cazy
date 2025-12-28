import {DatabaseManager} from '../storage/DatabaseManager';
import {CallInfo, CallType, CallState} from './WebRTCManager';

export class CallHistory {
  private static instance: CallHistory;

  private constructor() {}

  static getInstance(): CallHistory {
    if (!CallHistory.instance) {
      CallHistory.instance = new CallHistory();
    }
    return CallHistory.instance;
  }

  /**
   * Save call to history
   */
  async saveCall(call: CallInfo): Promise<void> {
    const db = DatabaseManager.getInstance();
    
    // In production, add call_history table to database
    // For now, store in AsyncStorage or similar
    try {
      const calls = await this.getCalls();
      calls.unshift(call);
      
      // Keep only last 100 calls
      const limited = calls.slice(0, 100);
      
      // Store in AsyncStorage (temporary, should use database)
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('call_history', JSON.stringify(limited));
    } catch (error) {
      console.error('Error saving call:', error);
    }
  }

  /**
   * Get call history
   */
  async getCalls(limit: number = 50): Promise<CallInfo[]> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const stored = await AsyncStorage.getItem('call_history');
      
      if (stored) {
        const calls: CallInfo[] = JSON.parse(stored);
        return calls.slice(0, limit);
      }
      
      return [];
    } catch (error) {
      console.error('Error getting calls:', error);
      return [];
    }
  }

  /**
   * Get calls for specific user
   */
  async getCallsForUser(userId: string): Promise<CallInfo[]> {
    const calls = await this.getCalls();
    return calls.filter(
      (call) => call.callerId === userId || call.calleeId === userId
    );
  }

  /**
   * Get missed calls
   */
  async getMissedCalls(): Promise<CallInfo[]> {
    const calls = await this.getCalls();
    return calls.filter((call) => call.state === 'missed');
  }

  /**
   * Clear call history
   */
  async clearHistory(): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem('call_history');
    } catch (error) {
      console.error('Error clearing history:', error);
    }
  }

  /**
   * Delete specific call
   */
  async deleteCall(callId: string): Promise<void> {
    const calls = await this.getCalls(1000);
    const filtered = calls.filter((call) => call.id !== callId);
    
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('call_history', JSON.stringify(filtered));
    } catch (error) {
      console.error('Error deleting call:', error);
    }
  }
}






