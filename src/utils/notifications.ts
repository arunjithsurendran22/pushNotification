import notifee from '@notifee/react-native';
import axios from 'axios';

// 🔥 Register token automatically
export async function registerTokenToBackend(token: string) {
  try {
    await axios.post('http://10.0.2.2:5000/register-token', { token });
    console.log('✅ Token sent to backend');
  } catch (err) {
    console.error('❌ Failed to send token:', err);
  }
}

// 🗑 Delete notification by orderId
export async function deleteByOrderId(orderId?: string) {
  if (!orderId) return;
  try {
    await notifee.cancelNotification(orderId);
    await notifee.cancelDisplayedNotification(orderId);
    console.log(`🗑 Notification for order ${orderId} deleted`);
  } catch (e) {
    console.error('Error deleting notification:', e);
  }
}

// Check if message is delete type
export function isDeleteMsg(msg: any) {
  return msg?.data?.action === 'delete' && !!msg?.data?.orderId;
}
