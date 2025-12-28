import React from 'react';
import {TouchableOpacity, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {CallType} from '../../core/call/WebRTCManager';

interface CallButtonProps {
  userId: string;
  type: CallType;
  onPress: (userId: string, type: CallType) => void;
}

export default function CallButton({userId, type, onPress}: CallButtonProps) {
  const iconName = type === 'video' ? 'videocam' : 'call';
  const color = type === 'video' ? '#4CAF50' : '#2196F3';

  return (
    <TouchableOpacity
      style={[styles.button, {backgroundColor: color}]}
      onPress={() => onPress(userId, type)}>
      <Icon name={iconName} size={24} color="#fff" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 5,
  },
});






