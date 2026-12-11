import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

/**
 * Temporary root component for the project foundation.
 * Replaced by the themed provider tree and RootNavigator in later phases.
 */
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>OrbitLog</Text>
      <Text style={styles.tagline}>Discover Beyond Earth</Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#F1F5F9',
    fontSize: 32,
    fontWeight: '700',
  },
  tagline: {
    color: '#67E8F9',
    fontSize: 16,
    marginTop: 8,
  },
});
