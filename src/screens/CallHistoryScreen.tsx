import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {CallHistory} from '../core/call/CallHistory';
import {CallInfo, CallType} from '../core/call/WebRTCManager';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {format} from 'date-fns';

export default function CallHistoryScreen() {
  const [calls, setCalls] = useState<CallInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalls();
  }, []);

  const loadCalls = async () => {
    try {
      const callHistory = CallHistory.getInstance();
      const callList = await callHistory.getCalls(100);
      setCalls(callList);
    } catch (error) {
      console.error('Error loading calls:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCallIcon = (call: CallInfo): string => {
    if (call.state === 'missed' || call.state === 'rejected') {
      return 'call-missed';
    }
    return call.type === 'video' ? 'videocam' : 'call';
  };

  const getCallColor = (call: CallInfo): string => {
    if (call.state === 'missed' || call.state === 'rejected') {
      return '#F44336';
    }
    if (call.state === 'connected') {
      return '#4CAF50';
    }
    return '#2196F3';
  };

  const formatCallTime = (timestamp?: number): string => {
    if (!timestamp) return '';
    return format(new Date(timestamp), 'MMM dd, HH:mm');
  };

  const formatDuration = (duration?: number): string => {
    if (!duration) return '';
    const seconds = Math.floor(duration / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const renderCall = ({item}: {item: CallInfo}) => {
    const identityManager = require('../core/identity/IdentityManager').IdentityManager.getInstance();
    const identity = identityManager.getIdentity();
    const isOutgoing = item.callerId === identity?.userId;
    const otherUserId = isOutgoing ? item.calleeId : item.callerId;

    return (
      <TouchableOpacity style={styles.callItem}>
        <View style={styles.avatar}>
          <Icon
            name={getCallIcon(item)}
            size={24}
            color={getCallColor(item)}
          />
        </View>
        <View style={styles.callInfo}>
          <Text style={styles.userName}>
            User_{otherUserId.slice(0, 8)}
          </Text>
          <View style={styles.callDetails}>
            <Icon
              name={isOutgoing ? 'call-made' : 'call-received'}
              size={14}
              color="#666"
            />
            <Text style={styles.callType}>
              {item.type === 'video' ? 'Video' : 'Voice'}
            </Text>
            {item.duration && (
              <>
                <Text style={styles.separator}>•</Text>
                <Text style={styles.duration}>
                  {formatDuration(item.duration)}
                </Text>
              </>
            )}
          </View>
        </View>
        <View style={styles.callMeta}>
          <Text style={styles.time}>
            {formatCallTime(item.startTime)}
          </Text>
          {item.type === 'video' && (
            <Icon name="videocam" size={16} color="#666" style={styles.videoIcon} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Call History</Text>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <Text>Loading...</Text>
        </View>
      ) : (
        <FlatList
          data={calls}
          renderItem={renderCall}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="call" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No call history</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  callInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  callDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  callType: {
    fontSize: 14,
    color: '#666',
  },
  separator: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 5,
  },
  duration: {
    fontSize: 14,
    color: '#666',
  },
  callMeta: {
    alignItems: 'flex-end',
  },
  time: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  videoIcon: {
    marginTop: 4,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
  },
});






