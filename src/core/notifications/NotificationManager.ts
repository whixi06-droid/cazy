import PushNotification from 'react-native-push-notification';
import {Message, Post} from '../../types';

export class NotificationManager {
  private static instance: NotificationManager;

  private constructor() {
    this.configure();
  }

  static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }
    return NotificationManager.instance;
  }

  /**
   * Configure push notifications
   */
  private configure(): void {
    PushNotification.configure({
      onRegister: function (token) {
        console.log('TOKEN:', token);
      },
      onNotification: function (notification) {
        console.log('NOTIFICATION:', notification);
      },
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },
      popInitialNotification: true,
      requestPermissions: true,
    });

    // Create default channel
    PushNotification.createChannel(
      {
        channelId: 'cazy-default',
        channelName: 'Cazy Notifications',
        channelDescription: 'Notifications for messages and social updates',
        playSound: true,
        soundName: 'default',
        importance: 4,
        vibrate: true,
      },
      (created) => console.log(`Channel created: ${created}`),
    );
  }

  /**
   * Show local notification for new message
   */
  showMessageNotification(message: Message, senderName: string): void {
    PushNotification.localNotification({
      channelId: 'cazy-default',
      title: senderName,
      message: message.content.length > 50 
        ? message.content.substring(0, 50) + '...' 
        : message.content,
      playSound: true,
      soundName: 'default',
      userInfo: {
        type: 'message',
        messageId: message.id,
        conversationId: message.conversationId,
      },
    });
  }

  /**
   * Show notification for new post from followed user
   */
  showPostNotification(post: Post, authorName: string): void {
    PushNotification.localNotification({
      channelId: 'cazy-default',
      title: authorName,
      message: post.content.length > 50 
        ? post.content.substring(0, 50) + '...' 
        : post.content,
      playSound: false,
      userInfo: {
        type: 'post',
        postId: post.id,
      },
    });
  }

  /**
   * Cancel all notifications
   */
  cancelAll(): void {
    PushNotification.cancelAllLocalNotifications();
  }

  /**
   * Cancel notification by ID
   */
  cancel(notificationId: string): void {
    PushNotification.cancelLocalNotifications({id: notificationId});
  }

  /**
   * Set badge count
   */
  setBadge(count: number): void {
    PushNotification.setApplicationIconBadgeNumber(count);
  }
}

