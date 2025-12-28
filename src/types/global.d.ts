// Global type definitions

declare module 'tweetnacl' {
  export function randomBytes(n: number): Uint8Array;
  export function hash(message: Uint8Array): Uint8Array;
  export const sign: {
    keyPair: {
      fromSeed(seed: Uint8Array): {publicKey: Uint8Array; secretKey: Uint8Array};
    };
    detached(message: Uint8Array, secretKey: Uint8Array): Uint8Array;
    detached: {
      verify(message: Uint8Array, signature: Uint8Array, publicKey: Uint8Array): boolean;
    };
  };
  export const box: {
    keyPair(): {publicKey: Uint8Array; secretKey: Uint8Array};
    before(publicKey: Uint8Array, secretKey: Uint8Array): Uint8Array;
    after(message: Uint8Array, nonce: Uint8Array, sharedSecret: Uint8Array): Uint8Array;
    open: {
      after(ciphertext: Uint8Array, nonce: Uint8Array, sharedSecret: Uint8Array): Uint8Array | null;
    };
  };
  export const secretbox: {
    (message: Uint8Array, nonce: Uint8Array, key: Uint8Array): Uint8Array;
    open(ciphertext: Uint8Array, nonce: Uint8Array, key: Uint8Array): Uint8Array | null;
  };
}

declare module 'tweetnacl-util' {
  export function encodeBase64(data: Uint8Array): string;
  export function decodeBase64(s: string): Uint8Array;
  export function encodeUTF8(s: string): Uint8Array;
  export function decodeUTF8(data: Uint8Array): string;
}

declare module 'bip39' {
  export function generateMnemonic(strength?: number): string;
  export function mnemonicToSeedSync(mnemonic: string): Buffer;
}

declare module 'ed25519-hd-key' {
  export function derivePath(path: string, seed: string): {key: Buffer};
}

declare module 'react-native-sqlite-storage' {
  export interface SQLiteDatabase {
    executeSql(sql: string, params?: any[]): Promise<[any]>;
    close(): Promise<void>;
  }
  
  export default {
    openDatabase(options: {name: string; location: string}): Promise<SQLiteDatabase>;
    DEBUG: boolean;
    enablePromise: (enable: boolean) => void;
  };
}

declare module 'libp2p' {
  export function createLibp2p(options: any): Promise<any>;
}

declare module '@libp2p/websockets' {
  export function webSockets(): any;
}

declare module '@libp2p/noise' {
  export function noise(): any;
}

declare module '@libp2p/mplex' {
  export function mplex(): any;
}

declare module '@libp2p/kad-dht' {
  export function kadDHT(options: any): any;
}

declare module '@libp2p/peer-id' {
  export function peerIdFromString(s: string): any;
}

declare module 'ipfs-core' {
  export function create(options?: any): Promise<any>;
}

declare module 'react-native-push-notification' {
  export interface Notification {
    channelId?: string;
    title: string;
    message: string;
    playSound?: boolean;
    soundName?: string;
    userInfo?: any;
  }
  
  export default {
    configure(options: any): void;
    localNotification(notification: Notification): void;
    createChannel(options: any, callback: (created: boolean) => void): void;
    cancelAllLocalNotifications(): void;
    cancelLocalNotifications(options: {id: string}): void;
    setApplicationIconBadgeNumber(count: number): void;
  };
}

// WebRTC types for React Native
declare global {
  interface MediaStream {
    getTracks(): MediaStreamTrack[];
    getVideoTracks(): MediaStreamTrack[];
    getAudioTracks(): MediaStreamTrack[];
    addTrack(track: MediaStreamTrack): void;
    removeTrack(track: MediaStreamTrack): void;
  }

  interface MediaStreamTrack {
    enabled: boolean;
    kind: string;
    stop(): void;
    getSettings(): MediaTrackSettings;
  }

  interface MediaTrackSettings {
    facingMode?: string;
  }

  interface RTCPeerConnection {
    addTrack(track: MediaStreamTrack, stream: MediaStream): RTCRtpSender;
    getSenders(): RTCRtpSender[];
    setLocalDescription(description: RTCSessionDescriptionInit): Promise<void>;
    setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void>;
    createOffer(): Promise<RTCSessionDescriptionInit>;
    createAnswer(): Promise<RTCSessionDescriptionInit>;
    addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
    close(): void;
    onicecandidate: ((event: RTCPeerConnectionIceEvent) => void) | null;
    ontrack: ((event: RTCTrackEvent) => void) | null;
    onconnectionstatechange: (() => void) | null;
    connectionState: string;
  }

  interface RTCRtpSender {
    replaceTrack(track: MediaStreamTrack | null): Promise<void>;
    track: MediaStreamTrack | null;
  }

  interface RTCTrackEvent {
    streams: MediaStream[];
  }

  interface RTCPeerConnectionIceEvent {
    candidate: RTCIceCandidate | null;
  }

  interface RTCIceCandidate {
    candidate: string;
    sdpMLineIndex: number | null;
    sdpMid: string | null;
  }

  interface RTCIceCandidateInit {
    candidate?: string;
    sdpMLineIndex?: number | null;
    sdpMid?: string | null;
  }

  interface RTCSessionDescription {
    type: RTCSdpType;
    sdp: string;
  }

  interface RTCSessionDescriptionInit {
    type: RTCSdpType;
    sdp?: string;
  }

  type RTCSdpType = 'offer' | 'answer' | 'pranswer' | 'rollback';

  var RTCPeerConnection: {
    new(configuration?: RTCConfiguration): RTCPeerConnection;
  };

  var RTCSessionDescription: {
    new(descriptionInitDict: RTCSessionDescriptionInit): RTCSessionDescription;
  };

  var RTCIceCandidate: {
    new(candidateInitDict?: RTCIceCandidateInit): RTCIceCandidate;
  };

  interface RTCConfiguration {
    iceServers?: RTCIceServer[];
  }

  interface RTCIceServer {
    urls: string | string[];
  }

  interface Navigator {
    mediaDevices: {
      getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream>;
    };
  }
}

