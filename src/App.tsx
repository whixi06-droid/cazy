import React, {useEffect, useState} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {StatusBar, ActivityIndicator, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {IdentityManager} from './core/identity/IdentityManager';
import {DatabaseManager} from './core/storage/DatabaseManager';
import {P2PManager} from './core/network/P2PManager';
import {IPFSManager} from './core/storage/IPFSManager';
import {IncomingCallHandler} from './core/call/IncomingCallHandler';

import OnboardingScreen from './screens/OnboardingScreen';
import ChatListScreen from './screens/ChatListScreen';
import ChatScreen from './screens/ChatScreen';
import FeedScreen from './screens/FeedScreen';
import ProfileScreen from './screens/ProfileScreen';
import CreatePostScreen from './screens/CreatePostScreen';
import CallHistoryScreen from './screens/CallHistoryScreen';
import IncomingCallNotification from './components/call/IncomingCallNotification';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => {
          let iconName: string;

          if (route.name === 'Feed') {
            iconName = 'home';
          } else if (route.name === 'Chat') {
            iconName = 'chat';
          } else if (route.name === 'Profile') {
            iconName = 'person';
          } else {
            iconName = 'circle';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}>
      <Tab.Screen name="Feed" component={FeedScreen} />
      <Tab.Screen name="Chat" component={ChatListScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function App(): JSX.Element {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize database
      const db = DatabaseManager.getInstance();
      await db.initialize();

      // Check if identity exists
      const identityManager = IdentityManager.getInstance();
      const identity = await identityManager.loadIdentity();

      if (identity) {
        setIsAuthenticated(true);
        
        // Initialize P2P and IPFS in background
        try {
          const p2pManager = P2PManager.getInstance();
          await p2pManager.initialize();

          const ipfsManager = IPFSManager.getInstance();
          await ipfsManager.initialize();

          // Initialize call handler
          IncomingCallHandler.getInstance();
        } catch (error) {
          console.error('Background initialization error:', error);
        }
      }

      setIsLoading(false);
    } catch (error) {
      console.error('App initialization error:', error);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="dark-content" />
      <IncomingCallNotification
        onAccept={async () => {
          const {WebRTCManager} = require('./core/call/WebRTCManager');
          const webrtcManager = WebRTCManager.getInstance();
          await webrtcManager.acceptCall();
        }}
        onReject={async () => {
          const {WebRTCManager} = require('./core/call/WebRTCManager');
          const webrtcManager = WebRTCManager.getInstance();
          await webrtcManager.rejectCall();
        }}
      />
      <Stack.Navigator screenOptions={{headerShown: false}}>
        {!isAuthenticated ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen 
              name="ChatDetail" 
              component={ChatScreen}
              options={{headerShown: true, title: 'Chat'}}
            />
            <Stack.Screen 
              name="CreatePost" 
              component={CreatePostScreen}
              options={{headerShown: true, title: 'Create Post'}}
            />
            <Stack.Screen 
              name="CallHistory" 
              component={CallHistoryScreen}
              options={{headerShown: true, title: 'Call History'}}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;

