import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  PermissionsAndroid,
  Platform,
  LogBox,
} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import axios from 'axios';
import {
  NavigationContainer,
  NavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import OrderScreen from './src/screens/OrderScreen';

/* 🔹 Ignore all dev warnings (optional, for clean UI) */
if (__DEV__) {
  LogBox.ignoreAllLogs(true);
}

/* -------------------------------------------------------------------------- */
/* 🔹 Typed navigation (for safe navigation props)                            */
/* -------------------------------------------------------------------------- */
export type RootStackParamList = {
  Home: undefined;
  Order: { orderId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

/* -------------------------------------------------------------------------- */
/* 🔹 Permission + Token + Channel setup                                      */
/* -------------------------------------------------------------------------- */
async function requestPermission() {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } else {
    await messaging().requestPermission();
  }
}

async function registerToken() {
  try {
    const token = await messaging().getToken();
    console.log('📱 FCM Token:', token);
    await axios.post('http://192.168.70.157:5000/register-token', { token });
  } catch (err: any) {
    console.error('❌ Token registration failed:', err.message);
  }
}

async function createChannels() {
  try {
    await notifee.createChannel({
      id: 'orders',
      name: 'Orders',
      importance: AndroidImportance.HIGH,
      sound: 'new_order',
    });
    await notifee.createChannel({
      id: 'cancellations',
      name: 'Cancellations',
      importance: AndroidImportance.HIGH,
      sound: 'cancellation',
    });
    console.log('✅ Notification channels ready');
  } catch (err: any) {
    console.error('⚠️ Channel creation failed:', err.message);
  }
}

/* -------------------------------------------------------------------------- */
/* 🔹 Home Screen                                                             */
/* -------------------------------------------------------------------------- */
function HomeScreen({ navigation }: { navigation: any }) {
  useEffect(() => {
    (async () => {
      await requestPermission();
      await registerToken();
      await createChannels();
    })();

    // 🟢 Foreground FCM message
    const unsubscribeMsg = messaging().onMessage(async remoteMessage => {
      const { action, orderId, title, body, type } = remoteMessage.data;

      if (action === 'delete' && orderId) {
        await notifee.cancelNotification(String(orderId));
        console.log(`🗑 Foreground delete ${orderId}`);
        return;
      }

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
    });

    // 🟣 App opened from background (user tapped notification)
    const unsubscribeOpen = messaging().onNotificationOpenedApp(remoteMessage => {
      const orderId = remoteMessage?.data?.orderId;
      if (orderId) {
        console.log('📤 [BG TAP → NAVIGATE]', orderId);
        navigation.navigate('Order', { orderId });
      }
    });

    // 🟠 App opened from killed state
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage?.data?.orderId) {
          console.log('🚀 [KILLED TAP → NAVIGATE]', remoteMessage.data.orderId);
          navigation.navigate('Order', { orderId: remoteMessage.data.orderId });
        }
      });

    // 🟡 Handle Notifee tap (when app is running in foreground)
    notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS && detail.notification?.data?.orderId) {
        const orderId = detail.notification.data.orderId;
        console.log('🟢 [FG TAP → NAVIGATE]', orderId);
        navigation.navigate('Order', { orderId });
      }
    });

    return () => {
      unsubscribeMsg();
      unsubscribeOpen();
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Push Notification Demo 🚀</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 🔹 App Component — handles delayed navigation                              */
/* -------------------------------------------------------------------------- */
export default function App() {
  const navRef = useRef<NavigationContainerRef<any>>(null);
  const navReady = useRef(false);

  // ⏱️ Handle background tap delay
  useEffect(() => {
    const interval = setInterval(() => {
      if (navReady.current && global.lastTappedOrderId && navRef.current) {
        console.log('🕓 [DELAYED NAV] →', global.lastTappedOrderId);
        navRef.current.navigate('Order', {
          orderId: global.lastTappedOrderId,
        });
        global.lastTappedOrderId = null;
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <NavigationContainer
      ref={navRef}
      onReady={() => {
        navReady.current = true;
        if (global.lastTappedOrderId && navRef.current) {
          navRef.current.navigate('Order', {
            orderId: global.lastTappedOrderId,
          });
          global.lastTappedOrderId = null;
        }
      }}>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Order" component={OrderScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { fontSize: 20, fontWeight: '600', color: '#333' },
});
