import messaging from '@react-native-firebase/messaging';
import notifee, { EventType } from '@notifee/react-native';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// 🔹 Global storage for delayed navigation
global.lastTappedOrderId = null;

// ✅ Handle Notifee background tap
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS && detail.notification?.data?.orderId) {
    global.lastTappedOrderId = detail.notification.data.orderId;
    console.log('🟢 [BG TAP] Notification pressed:', global.lastTappedOrderId);
  }
});

// ✅ Background & killed-state message handler
messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log('📩 [BG/KILLED] Message received:', remoteMessage);

  const { action, orderId, title, body, type } = remoteMessage.data || {};

  try {
    // 🗑 Delete notification if instructed
    if (action === 'delete' && orderId) {
      await notifee.cancelNotification(String(orderId));
      await notifee.cancelDisplayedNotification(String(orderId));
      console.log(`🗑 [BG] Deleted notification ${orderId}`);
      return;
    }

    // 🔔 Display normal notification
    await notifee.displayNotification({
      id: String(orderId),
      title: title || 'Notification',
      body: body || 'You have a message',
      android: {
        channelId: type === 'cancellation' ? 'cancellations' : 'orders',
        pressAction: { id: 'default' },
      },
      data: remoteMessage.data,
    });
  } catch (err) {
    console.log('⚠️ [BG HANDLER ERROR]:', err);
  }
});

AppRegistry.registerComponent(appName, () => App);
