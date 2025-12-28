import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import {ChatManager} from '../core/chat/ChatManager';
import {Message, Conversation} from '../types';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {IdentityManager} from '../core/identity/IdentityManager';
import {WebRTCManager, CallInfo, CallType} from '../core/call/WebRTCManager';
import CallScreen from '../components/call/CallScreen';
import CallButton from '../components/call/CallButton';

interface ChatScreenProps {
  route: any;
  navigation: any;
}

export default function ChatScreen({route, navigation}: ChatScreenProps) {
  const {conversation} = route.params;
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [currentCall, setCurrentCall] = useState<CallInfo | null>(null);
  const [callType, setCallType] = useState<CallType>('audio');
  const identityManager = IdentityManager.getInstance();
  const identity = identityManager.getIdentity();
  const webrtcManager = WebRTCManager.getInstance();

  useEffect(() => {
    loadMessages();
    
    // Refresh messages every 2 seconds
    const interval = setInterval(loadMessages, 2000);
    
    // Listen for incoming calls
    const unsubscribe = webrtcManager.onCallStateChange((call) => {
      if (call.calleeId === identity?.userId || call.callerId === identity?.userId) {
        setCurrentCall(call);
        if (call.state === 'ringing' || call.state === 'connected') {
          setIsCalling(true);
          setCallType(call.type);
        }
        if (call.state === 'ended' || call.state === 'rejected') {
          setIsCalling(false);
          setCurrentCall(null);
        }
      }
    });
    
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [conversation.id, identity?.userId]);

  const loadMessages = async () => {
    try {
      const chatManager = ChatManager.getInstance();
      const msgs = await chatManager.getMessages(conversation.id);
      setMessages(msgs);
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({animated: false});
      }, 100);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    try {
      const chatManager = ChatManager.getInstance();
      await chatManager.sendMessage(conversation.id, inputText.trim());
      setInputText('');
      loadMessages();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const renderMessage = ({item}: {item: Message}) => {
    const isMe = item.senderId === identity?.userId;
    
    return (
      <View
        style={[
          styles.messageContainer,
          isMe ? styles.myMessage : styles.otherMessage,
        ]}>
        <Text style={styles.messageText}>{item.content}</Text>
        <Text style={styles.messageTime}>
          {formatTime(item.timestamp)}
        </Text>
      </View>
    );
  };

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  };

  const handleCall = async (type: CallType) => {
    try {
      const otherUserId = conversation.participants.find(
        p => p !== identity?.userId
      );
      if (!otherUserId) return;

      const call = await webrtcManager.initiateCall(otherUserId, type);
      setCurrentCall(call);
      setCallType(type);
      setIsCalling(true);
    } catch (error) {
      console.error('Error initiating call:', error);
    }
  };

  const handleEndCall = () => {
    setIsCalling(false);
    setCurrentCall(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {conversation.name || 'Chat'}
        </Text>
        <View style={styles.headerActions}>
          <CallButton
            userId={conversation.participants.find(p => p !== identity?.userId) || ''}
            type="audio"
            onPress={handleCall}
          />
          <CallButton
            userId={conversation.participants.find(p => p !== identity?.userId) || ''}
            type="video"
            onPress={handleCall}
          />
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({animated: true});
        }}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type a message..."
          multiline
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={styles.sendButton}
          onPress={sendMessage}>
          <Icon name="send" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Call Screen Modal */}
      <Modal
        visible={isCalling}
        animationType="slide"
        transparent={false}
        onRequestClose={handleEndCall}>
        {currentCall && (
          <CallScreen
            callId={currentCall.id}
            userId={
              currentCall.callerId === identity?.userId
                ? currentCall.calleeId
                : currentCall.callerId
            }
            callType={callType}
            onEndCall={handleEndCall}
          />
        )}
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  messagesList: {
    padding: 15,
  },
  messageContainer: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 10,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
  },
  messageText: {
    fontSize: 16,
    color: '#000',
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 12,
    color: '#666',
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    padding: 10,
  },
});

