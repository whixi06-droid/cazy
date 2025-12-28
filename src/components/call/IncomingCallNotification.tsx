import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import {WebRTCManager, CallInfo} from '../../core/call/WebRTCManager';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface IncomingCallNotificationProps {
  onAccept: () => void;
  onReject: () => void;
}

export default function IncomingCallNotification({
  onAccept,
  onReject,
}: IncomingCallNotificationProps) {
  const [call, setCall] = useState<CallInfo | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const webrtcManager = WebRTCManager.getInstance();
    
    const unsubscribe = webrtcManager.onCallStateChange((updatedCall) => {
      if (updatedCall.state === 'ringing') {
        setCall(updatedCall);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      } else {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => setCall(null));
      }
    });

    return unsubscribe;
  }, [fadeAnim]);

  if (!call || call.state !== 'ringing') {
    return null;
  }

  const handleAccept = async () => {
    await onAccept();
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleReject = async () => {
    const webrtcManager = WebRTCManager.getInstance();
    await webrtcManager.rejectCall();
    await onReject();
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-100, 0],
              }),
            },
          ],
        },
      ]}>
      <View style={styles.content}>
        <View style={styles.avatar}>
          <Icon
            name={call.type === 'video' ? 'videocam' : 'call'}
            size={30}
            color="#fff"
          />
        </View>
        <View style={styles.info}>
          <Text style={styles.userName}>
            User_{call.callerId.slice(0, 8)}
          </Text>
          <Text style={styles.callType}>
            {call.type === 'video' ? 'Video' : 'Voice'} call
          </Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.rejectButton]}
            onPress={handleReject}>
            <Icon name="call-end" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.acceptButton]}
            onPress={handleAccept}>
            <Icon name="call" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: '#212121',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3390ec',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  info: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  callType: {
    fontSize: 14,
    color: '#999',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
  },
  rejectButton: {
    backgroundColor: '#F44336',
  },
});

