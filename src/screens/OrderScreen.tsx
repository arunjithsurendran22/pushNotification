import React, { useState } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

/** 🔹 Define stack param list for type safety */
type RootStackParamList = {
  Home: undefined;
  Order: { orderId: string };
};

/** 🔹 Props for this screen */
type Props = NativeStackScreenProps<RootStackParamList, 'Order'>;

export default function OrderScreen({ route }: Props) {
  const { orderId } = route.params;
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);

  /** ✅ Accept Order */
  const handleAcceptOrder = async () => {
    try {
      setLoading(true);
      const res = await axios.post('http://192.168.70.157:5000/accept-order', {
        orderId,
      });

      if (res.data.success) {
        setAccepted(true);
        Alert.alert('✅ Order Accepted', `Order #${orderId} accepted successfully.`);
      } else {
        Alert.alert('⚠️ Failed', res.data.error || 'Unable to accept the order.');
      }
    } catch (err: any) {
      console.error('❌ Accept error:', err.message);
      Alert.alert('Error', err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  /** ❌ Cancel Order — only allowed after accepting */
  const handleCancelOrder = async () => {
    if (!accepted) {
      Alert.alert('⚠️ Not Allowed', 'You must accept the order before cancelling.');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post('http://192.168.70.157:5000/send-cancel', {
        orderId,
      });

      if (res.data.success) {
        Alert.alert('❌ Order Cancelled', `Order #${orderId} cancelled successfully.`);
      } else {
        Alert.alert('⚠️ Failed', res.data.error || 'Unable to cancel order.');
      }
    } catch (err: any) {
      console.error('❌ Cancel error:', err.message);
      Alert.alert('Error', err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order Details</Text>
      <Text style={styles.orderText}>🧾 Order ID: {orderId}</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#3498db" />
      ) : !accepted ? (
        <Button
          title="✅ Accept Order"
          onPress={handleAcceptOrder}
          color="#27ae60"
        />
      ) : (
        <Button
          title="❌ Cancel Order"
          onPress={handleCancelOrder}
          color="#e74c3c"
        />
      )}
    </View>
  );
}

/** 🔹 Styles */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#2c3e50',
  },
  orderText: {
    fontSize: 18,
    marginBottom: 40,
    color: '#34495e',
  },
});
