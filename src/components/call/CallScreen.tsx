import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {WebRTCManager, CallInfo, CallType} from '../../core/call/WebRTCManager';
import {CallHistory} from '../../core/call/CallHistory';
import Icon from 'react-native-vector-icons/MaterialIcons';
// Note: RTCView requires react-native-webrtc
// import {RTCView} from 'react-native-webrtc';

interface CallScreenProps {
  callId: string;
  userId: string;
  callType: CallType;
  onEndCall: () => void;
}

const {width, height} = Dimensions.get('window');

export default function CallScreen({
  callId,
  userId,
  callType,
  onEndCall,
}: CallScreenProps) {
  const [call, setCall] = useState<CallInfo | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(callType === 'video');
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const localVideoRef = useRef<any>(null);
  const remoteVideoRef = useRef<any>(null);

  const webrtcManager = WebRTCManager.getInstance();
  const callHistory = CallHistory.getInstance();

  useEffect(() => {
    const unsubscribe = webrtcManager.onCallStateChange((updatedCall) => {
      setCall(updatedCall);
      
      if (updatedCall.state === 'ended' || updatedCall.state === 'rejected') {
        callHistory.saveCall(updatedCall);
        onEndCall();
      }
    });

    const currentCall = webrtcManager.getCurrentCall();
    if (currentCall) {
      setCall(currentCall);
    }

    // Setup video streams
    const localStream = webrtcManager.getLocalStream();
    const remoteStream = webrtcManager.getRemoteStream();

    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }

    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }

    return unsubscribe;
  }, []);

  const handleEndCall = async () => {
    await webrtcManager.endCall();
    onEndCall();
  };

  const handleAccept = async () => {
    await webrtcManager.acceptCall();
  };

  const handleReject = async () => {
    await webrtcManager.rejectCall();
  };

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    webrtcManager.toggleAudio(!newMuted);
  };

  const toggleVideo = () => {
    const newEnabled = !isVideoEnabled;
    setIsVideoEnabled(newEnabled);
    webrtcManager.toggleVideo(newEnabled);
  };

  const toggleSpeaker = () => {
    setIsSpeakerOn(!isSpeakerOn);
    // In production, implement speaker toggle
  };

  const switchCamera = async () => {
    await webrtcManager.switchCamera();
  };

  if (!call) {
    return (
      <View style={styles.container}>
        <Text>Loading call...</Text>
      </View>
    );
  }

  const isIncoming = call.state === 'ringing';
  const isConnected = call.state === 'connected';

  return (
    <View style={styles.container}>
      {/* Remote Video (Full Screen) */}
      {callType === 'video' && isConnected && (
        <View style={styles.remoteVideo}>
          {/* RTCView will be rendered here when react-native-webrtc is installed */}
          <Text style={styles.videoPlaceholder}>Remote Video</Text>
        </View>
      )}

      {/* Local Video (Picture in Picture) */}
      {callType === 'video' && isConnected && (
        <View style={styles.localVideoContainer}>
          <View style={styles.localVideo}>
            {/* RTCView will be rendered here when react-native-webrtc is installed */}
            <Text style={styles.videoPlaceholder}>Local Video</Text>
          </View>
        </View>
      )}

      {/* Call Info Overlay */}
      <View style={styles.overlay}>
        {!isConnected && (
          <View style={styles.callInfo}>
            <View style={styles.avatar}>
              <Icon name="person" size={40} color="#fff" />
            </View>
            <Text style={styles.userName}>{userId}</Text>
            <Text style={styles.callStatus}>
              {isIncoming ? 'Incoming call' : 'Calling...'}
            </Text>
            {call.duration && (
              <Text style={styles.duration}>
                {formatDuration(call.duration)}
              </Text>
            )}
          </View>
        )}

        {/* Call Controls */}
        <View style={styles.controls}>
          {isIncoming ? (
            <>
              <TouchableOpacity
                style={[styles.button, styles.rejectButton]}
                onPress={handleReject}>
                <Icon name="call-end" size={30} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.acceptButton]}
                onPress={handleAccept}>
                <Icon name="call" size={30} color="#fff" />
              </TouchableOpacity>
            </>
          ) : isConnected ? (
            <>
              <TouchableOpacity
                style={[styles.button, isMuted ? styles.buttonMuted : styles.buttonNormal]}
                onPress={toggleMute}>
                <Icon
                  name={isMuted ? 'mic-off' : 'mic'}
                  size={24}
                  color="#fff"
                />
              </TouchableOpacity>

              {callType === 'video' && (
                <>
                  <TouchableOpacity
                    style={[styles.button, isVideoEnabled ? styles.buttonNormal : styles.buttonMuted]}
                    onPress={toggleVideo}>
                    <Icon
                      name={isVideoEnabled ? 'videocam' : 'videocam-off'}
                      size={24}
                      color="#fff"
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonNormal]}
                    onPress={switchCamera}>
                    <Icon name="flip-camera-ios" size={24} color="#fff" />
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                style={[styles.button, isSpeakerOn ? styles.buttonActive : styles.buttonNormal]}
                onPress={toggleSpeaker}>
                <Icon name="volume-up" size={24} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.endButton]}
                onPress={handleEndCall}>
                <Icon name="call-end" size={30} color="#fff" />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.button, styles.endButton]}
              onPress={handleEndCall}>
              <Icon name="call-end" size={30} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const formatDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  remoteVideo: {
    position: 'absolute',
    width: width,
    height: height,
  },
  localVideoContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 120,
    height: 160,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#333',
  },
  localVideo: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
  },
  callInfo: {
    alignItems: 'center',
    marginTop: 100,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  callStatus: {
    fontSize: 16,
    color: '#ccc',
    marginBottom: 5,
  },
  duration: {
    fontSize: 18,
    color: '#fff',
    marginTop: 10,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginBottom: 50,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonNormal: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  buttonMuted: {
    backgroundColor: 'rgba(255, 0, 0, 0.5)',
  },
  buttonActive: {
    backgroundColor: 'rgba(0, 255, 0, 0.5)',
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
  },
  rejectButton: {
    backgroundColor: '#F44336',
  },
  endButton: {
    backgroundColor: '#F44336',
  },
  videoPlaceholder: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
});

